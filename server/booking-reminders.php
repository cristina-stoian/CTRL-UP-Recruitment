<?php
declare(strict_types=1);

require_once __DIR__ . '/../dist/api/recruitment.php';

set_error_handler(static function ($errno, $errstr, $errfile, $errline) {
    if (!(error_reporting() & $errno)) return false;
    throw new ErrorException($errstr, 0, $errno, $errfile, $errline);
});

try {
    $bookingConfig = booking_config();
    if (!$bookingConfig || !$bookingConfig['reminderEnabled']) {
        exit(0);
    }

    $settings = recruitment_settings();
    $db = booking_db($settings);

    $reminderHours = $bookingConfig['reminderHours'];
    $reminderWindow = 300;

    $reminderTimeMin = time() + ($reminderHours * 3600) - $reminderWindow;
    $reminderTimeMax = time() + ($reminderHours * 3600) + $reminderWindow;

    $query = $db->prepare('
        SELECT id, visitor_name, visitor_email, meeting_start, google_meet_url
        FROM bookings
        WHERE status = "confirmed"
        AND reminder_sent = 0
        AND meeting_start BETWEEN ? AND ?
    ');
    $query->execute([$reminderTimeMin, $reminderTimeMax]);

    $tz = new DateTimeZone($bookingConfig['timezone']);

    while ($booking = $query->fetch(PDO::FETCH_ASSOC)) {
        try {
            $meetTime = new DateTime('@' . $booking['meeting_start']);
            $meetTime->setTimezone($tz);
            $timeStr = $meetTime->format('Y-m-d H:i') . ' ' . $tz->getName();

            $mail = cv_smtp($settings);
            $mail->clearAddresses();
            $mail->addAddress($booking['visitor_email'], $booking['visitor_name']);
            $mail->Subject = 'Reminder — Your upcoming CtrlUp meeting';

            $rescheduleLink = getenv('APP_URL') ?: 'https://ctrl-up.ro';
            $rescheduleLink .= '/reschedule.html?booking=' . urlencode($booking['id']);

            $html = <<<HTML
<html>
<body style="font-family: 'Plus Jakarta Sans', sans-serif; color: #333;">
<div style="max-width: 600px; margin: 0 auto; background: #fffaf1; padding: 40px; border-radius: 8px;">
    <h1 style="color: #ff7a00; margin-bottom: 20px;">Reminder: Your upcoming CtrlUp meeting</h1>
    <p>Hi {$booking['visitor_name']},</p>
    <p>This is a reminder that your introductory call with CtrlUp is coming up:</p>
    
    <div style="background: white; padding: 20px; border-radius: 6px; margin: 20px 0; border-left: 4px solid #ff7a00;">
        <p><strong>Meeting Time:</strong> $timeStr</p>
        <p><strong>Google Meet Link:</strong> <a href="{$booking['google_meet_url']}" style="color: #ff7a00;">Join the meeting</a></p>
        <p><strong>Booking Reference:</strong> {$booking['id']}</p>
    </div>
    
    <p><a href="{$booking['google_meet_url']}" style="display: inline-block; background: #ff7a00; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 600;">Join meeting</a></p>
    
    <p style="margin-top: 30px;">
        <a href="$rescheduleLink" style="color: #ff7a00; text-decoration: none; margin-right: 20px;">Reschedule</a> |
        <a href="$rescheduleLink?cancel=1" style="color: #666; text-decoration: none;">Cancel</a>
    </p>
    
    <p style="color: #999; font-size: 12px; margin-top: 30px;">If you have any questions, contact us at contact@ctrl-up.ro</p>
</div>
</body>
</html>
HTML;

            $mail->msgHTML($html);
            $mail->AltBody = "Hi {$booking['visitor_name']},\n\nReminder: Your CtrlUp meeting is at $timeStr\n\n"
                . "Join: {$booking['google_meet_url']}\n"
                . "Reference: {$booking['id']}\n\n"
                . "Contact: contact@ctrl-up.ro";

            if ($mail->send()) {
                $db->prepare('UPDATE bookings SET reminder_sent = 1 WHERE id = ?')->execute([$booking['id']]);

                $mail->clearAddresses();
                $mail->addAddress($bookingConfig['notificationEmail']);
                $mail->Subject = 'Meeting reminder sent — ' . $booking['visitor_name'];
                $mail->Body = "Reminder sent for booking {$booking['id']} at $timeStr";
                $mail->send();
            }
        } catch (Throwable $e) {
            error_log("BOOKING REMINDER ERROR for {$booking['id']}: " . $e->getMessage());
        }
    }

    exit(0);
} catch (Throwable $e) {
    error_log("BOOKING REMINDER WORKER ERROR: " . $e->getMessage());
    exit(1);
}
