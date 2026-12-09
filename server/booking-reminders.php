<?php
declare(strict_types=1);
// Private CLI worker: php /private/booking-reminders.php /absolute/public_html
if (PHP_SAPI !== 'cli') exit(1);
umask(0077);
$root=realpath($argv[1]??'');
if (!$root||!is_file($root.'/api/booking-service.php')) exit(1);
$_SERVER['DOCUMENT_ROOT']=$root;
require $root.'/api/booking-service.php';
try {
    $s=booking_settings(); $b=$s['google_booking'];
    if (($b['email_enabled']??false)!==true) exit(0);
    booking_lock($s,function() use($s,$b) {
        $db=booking_db($s); $g=null;
        // Reconcile up to five uncertain provider outcomes. Do not retry an event creation from cron.
        $pending=$db->query("SELECT * FROM bookings WHERE state IN ('creating','moving','cancelling') ORDER BY updated LIMIT 5")->fetchAll();
        foreach ($pending as $r) {
            $g??=new BookingGoogle($b);
            try { booking_reconcile($db,$g,$r); }
            catch (Throwable) { error_log('CTRL-UP booking requires manual reconciliation.'); }
            $db->prepare('UPDATE bookings SET updated=? WHERE id=?')->execute([time(),$r['id']]);
        }
        $rows=$db->query("SELECT * FROM bookings WHERE state IN ('confirmed','cancelled') AND expires>".time()." AND (mailed_version<version OR internal_version<version OR (state='confirmed' AND (meet='' OR (reminder_version<version AND start<".(time()+86400)." AND start>".time().")))) ORDER BY updated LIMIT 3")->fetchAll();
        foreach ($rows as $r) {
            // Google conference creation is asynchronous. Do not send confirmation until the link exists.
            if ($r['state']==='confirmed' && $r['meet']==='') {
                $g??=new BookingGoogle($b); $e=$g->get($r['id']);
                if (!$e) continue;
                $r=booking_confirm($db,$r,$e,(int)$r['start']);
                if ($r['meet']==='') continue;
            }
            $when=(new DateTimeImmutable('@'.$r['start']))->setTimezone(new DateTimeZone(BOOKING_TZ))->format('D, d M Y H:i T');
            $link=BOOKING_ORIGIN.'/book-a-call.html#manage='.$r['id'].'.'.booking_manage_token($b,$r['id']);
            $cancelled=$r['state']==='cancelled'; $label=$cancelled?'Cancelled':((int)$r['version']>1?'Rescheduled':'Confirmed');
            foreach (['mailed_version','internal_version','reminder_version'] as $field) {
                if ((int)$r[$field]>=(int)$r['version']) continue;
                if ($field==='reminder_version' && ($cancelled||(int)$r['start']<=time()||(int)$r['start']>time()+86400)) continue;
                // Expired appointments must not generate late confirmations or reminders.
                if (!$cancelled && (int)$r['start']<=time()) continue;
                $mail=cv_smtp($s); $mail->clearAllRecipients();
                $internal=$field==='internal_version';
                $mail->addAddress($internal?$b['test_email']:$r['email']);
                $mail->Subject='[STAGING] CTRL-UP — '.($field==='reminder_version'?'Meeting reminder':$label);
                $mail->Body="CTRL-UP introductory call\nStatus: $label\nTime: $when (Europe/Bucharest)\nReference: ".$r['id']."\n";
                if ($internal) $mail->Body.="Name: ".$r['name']."\nCompany: ".$r['company']."\nEmail: ".$r['email']."\nTopic: ".$r['topic']."\n";
                elseif (!$cancelled) $mail->Body.="Google Meet: ".$r['meet']."\nManage booking: $link\n";
                if (!$mail->send()) throw new RuntimeException('Booking email failed.');
                $db->prepare("UPDATE bookings SET $field=? WHERE id=?")->execute([$r['version'],$r['id']]);
            }
        }
        $db->prepare("DELETE FROM bookings WHERE expires<=? AND state IN ('confirmed','cancelled')")->execute([time()]);
        // Pending/ambiguous mutations are deliberately not deleted: reconcile manually before releasing a slot.
    });
    exit(0);
} catch (Throwable) { error_log('CTRL-UP staging booking worker unavailable; inspect private records.'); exit(1); }
