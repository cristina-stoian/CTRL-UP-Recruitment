"""Synthetic multipart endpoint test. Pass --live to use the private local Anthropic configuration."""
import base64
import contextlib
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer

ROOT = Path(__file__).resolve().parents[1]
LIVE = '--live' in sys.argv
VERSION = json.loads((ROOT / 'src/privacy-terms.json').read_text())['version']
PROFILES = [
    ['Platform Engineer', 'Summary: Infrastructure engineer focused on reliable software releases.',
     'Experience', 'Platform Engineer | Example Systems | 2022 - present',
     'Automated Kubernetes releases and reduced median deployment time from 20 to 12 minutes.',
     'Introduced rollback checks and maintained Terraform modules for three services.',
     'Systems Engineer | Example Labs | 2019 - 2022', 'Maintained Linux build agents and monitored CI pipelines.',
     'Skills: Linux, Kubernetes, Terraform, Python', 'Education: BS Computer Science, 2019'],
    ['Programme Manager', 'Summary: Programme delivery and stakeholder coordination.',
     'Experience', 'Programme Manager | Example Services | 2021 - present',
     'Coordinated three delivery teams and chaired monthly stakeholder risk reviews.',
     'Established a dependency register for a multi-team migration programme.',
     'Project Coordinator | Example Studio | 2018 - 2021', 'Tracked delivery milestones and prepared budget reports.',
     'Skills: programme planning, risk management, stakeholder communication', 'Education: BA Business, 2018']
]


def document(profile):
    lines = ['Alex Example | Curriculum Vitae', 'alex@example.invalid', *profile]
    text = ('BT /F1 11 Tf 42 752 Td 17 TL ' + ' T* '.join(f'({line}) Tj' for line in lines) + ' ET').encode()
    objects = [b'<< /Type /Catalog /Pages 2 0 R >>', b'<< /Type /Pages /Count 1 /Kids [3 0 R] >>',
               b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
               b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
               f'<< /Length {len(text)} >>\nstream\n'.encode() + text + b'\nendstream',
               b'<< /Subject (An ordinary /JS metadata example) >>']
    data = b'%PDF-1.4\n'
    offsets = []
    for i, obj in enumerate(objects, 1):
        offsets.append(len(data))
        data += f'{i} 0 obj\n'.encode() + obj + b'\nendobj\n'
    start = len(data)
    data += b'xref\n0 7\n0000000000 65535 f \n'
    data += b''.join(f'{n:010} 00000 n \n'.encode() for n in offsets)
    return data + f'trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n{start}\n%%EOF\n'.encode()


class Mock(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        if self.path == '/fail':
            self.send_error(503)
            return
        message = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        pdf = base64.b64decode(message['messages'][0]['content'][0]['source']['data'])
        assert pdf.startswith(b'%PDF')
        assessment = {k: {'score': 15, 'comment': 'Describe the outcome of the listed project.'}
                      for k in ['structura', 'impact', 'claritate', 'ats']}
        assessment.update(is_cv=True, verdict='Synthetic response.', strengths=['Clear role.', 'Relevant project.'],
                          fixes=['Add context.', 'Explain scope.', 'Describe outcomes.'])
        self.send_response(200)
        self.end_headers()
        self.wfile.write(json.dumps({'content': [{'type': 'text', 'text': json.dumps(assessment)}]}).encode())


def upload(url, pdf, share=False, consent="da", fields=None):
    boundary = 'ctrlupSyntheticFixture'
    parts = []
    for name, value in fields.items() if fields else [('consent', consent), ('privacyVersion', VERSION), ('share_cv_with_ctrlup', '1' if share else '0')]:
        parts.append(f'Content-Disposition: form-data; name="{name}"\r\n\r\n{value}'.encode())
    parts.append(b'Content-Disposition: form-data; name="cv"; filename="synthetic.pdf"\r\nContent-Type: application/pdf\r\n\r\n' + pdf)
    body = b''.join(b'--' + boundary.encode() + b'\r\n' + p + b'\r\n' for p in parts) + b'--' + boundary.encode() + b'--\r\n'
    req = urllib.request.Request(url, body, {'Content-Type': 'multipart/form-data; boundary=' + boundary})
    if fields:
        req.add_header("Origin", "https://staging.ctrl-up.ro")
    try:
        with urllib.request.urlopen(req, timeout=100) as response:
            return response.status, json.load(response)
    except urllib.error.HTTPError as error:
        return error.code, json.load(error)


with tempfile.TemporaryDirectory() as tmp, contextlib.ExitStack() as cleanup:
    directory = Path(tmp)
    config = directory / 'config.php'
    mock = HTTPServer(('127.0.0.1', 0), Mock)
    threading.Thread(target=mock.serve_forever, daemon=True).start()
    cleanup.callback(mock.server_close)
    cleanup.callback(mock.shutdown)
    config.write_text("""<?php
$c = getenv('CV_TEST_LIVE') ? require getenv('CV_TEST_CONFIG') : [];
return [
'anthropic_api_key'=>$c['anthropic_api_key'] ?? 'synthetic-key',
'model'=>$c['model'] ?? 'claude-haiku-5-5',
'api_version'=>$c['api_version'] ?? '2026-10-21',
'api_url'=>getenv('CV_TEST_LIVE') ? 'https://api.anthropic.com/v1/messages' : getenv('CV_TEST_MOCK'),
'data_dir'=>__DIR__.'/data','hash_salt'=>str_repeat('synthetic',4),'limit_per_ip_per_day'=>2,
];""")
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        port = sock.getsockname()[1]
    env = dict(os.environ, CTRLUP_CONFIG_PATH=str(config), CV_TEST_CONFIG=str(ROOT / 'ctrlup-config.php'),
               CV_TEST_LIVE='1' if LIVE else '', CV_TEST_MOCK=f'http://127.0.0.1:{mock.server_port}/')
    for key in list(env):
        if key.startswith(('CTRLUP_CANDIDATE_', 'CTRLUP_JOOBLE_', 'JOOBLE_')):
            del env[key]
    router = directory / 'router.php'
    router.write_text("""<?php
if (!in_array($_SERVER['REQUEST_URI'], ['/candidate-test','/recruitment-test'],true)) return false;
require $_SERVER['DOCUMENT_ROOT'].'/api/recruitment.php';
try {
    if ($_SERVER['REQUEST_URI'] === '/candidate-test') career_candidate_pdf($_FILES['cv']);
    else recruitment_document($_FILES['cv']);
    echo '{"ok":true}';
} catch (InvalidArgumentException $e) {http_response_code(400); echo '{"ok":false}';}
""")
    server = subprocess.Popen(['php','-d','upload_max_filesize=5M','-d','post_max_size=8M','-S',
                               f'127.0.0.1:{port}','-t',str(ROOT/'public'),str(router)],env=env,stderr=subprocess.DEVNULL)
    cleanup.callback(server.wait)
    cleanup.callback(server.terminate)
    for attempt in range(60):
        try:
            socket.create_connection(('127.0.0.1',port),.1).close()
            break
        except OSError:
            time.sleep(.05)
    url = f'http://127.0.0.1:{port}/api/analyze-cv.php'
    sample = directory/'cv.pdf'
    sample.write_bytes(document(PROFILES[0]))
    def transformed(name, args):
        target = directory / name
        subprocess.run(['qpdf', *args, str(target)], check=True)
        return target.read_bytes()
    protected = transformed('encrypted.pdf',['--encrypt','synthetic','owner', '256','--',str(sample)])
    compressed = transformed('compressed.pdf',['--object-streams=generate',str(sample)])
    six = transformed('six.pdf',['--empty','--pages', *([str(sample)] * 6),'--'])
    note = directory/'note.txt'
    note.write_text('Synthetic attachment')
    attached = transformed('attached.pdf',[str(sample),'--add-attachment',str(note),'--'])
    assert upload(url, attached)[0] == 400  # Missing option defaults to strict.
    if not LIVE:
        config.write_text(config.read_text().replace("return [", "return [\n'cv_allow_active_pdf_analysis'=>true,")
                          .replace("'limit_per_ip_per_day'=>2", "'limit_per_ip_per_day'=>3"))
        status, result = upload(url, attached)
        assert status == 200 and result['cv_sharing']['status'] == 'not_requested'
        assert upload(url, attached, share=True)[0] == 400
    for route in ['candidate-test','recruitment-test']:
        fixture_url = f'http://127.0.0.1:{port}/{route}'
        assert upload(fixture_url,compressed)[0] == 200
        assert upload(fixture_url,attached)[0] == 400
    for fixture,code in [(b'',400),(b'%PDF-1.7\ncorrupt\n%%EOF',400),(b'x'*(5*1024*1024+1),413),(protected,400),(six,400)]:
        actual, result = upload(url,fixture)
        assert actual == code, (actual, result.get('error'))
    for i, pdf in enumerate([compressed,document(PROFILES[1])]):
        status, result = upload(url,pdf)
        assert status == 200, (status,result.get('error'))
        assert result['ok'] and len(result['categories'])==4 and len(result['fixes'])==3
        assert result['cv_sharing']['status']=='not_requested'
        if LIVE:
            print('Synthetic profile', i+1, result['fixes'])
    assert upload(url,compressed)[0]==429
    if not LIVE:
        assert upload(url,compressed,consent='')[0]==400
        # The synthetic transport has no network implementation.
        (directory/'transport.php').write_text("""<?php
namespace PHPMailer\\PHPMailer;
#[\\AllowDynamicProperties]
class PHPMailer {
    const ENCRYPTION_SMTPS='ssl', ENCODING_BASE64='base64';
    function isSMTP(){}
    function setFrom(...$args){}
    function addAddress($to){$this->to=$to;}
    function addStringAttachment($pdf,...$args){$this->pdf=$pdf;}
    function send(){
        if ($this->to!=='contact@ctrl-up.ro'||$this->Subject!=='New candidate CV submission | CTRL-UP') return false;
        file_put_contents(__DIR__.'/sent',$this->pdf,FILE_APPEND);
        return !file_exists(__DIR__.'/fail');
    }
}""")
        config.write_text(config.read_text().replace("'limit_per_ip_per_day'=>3","'limit_per_ip_per_day'=>10").replace("return [","""return [
'candidate_privacy_approved'=>true,'cv_retention_days'=>1,
'jooble_registration_enabled'=>true,'jooble_api_key'=>'synthetic','jooble_cache_ttl_seconds'=>3600,
'jooble_cache_dir'=>__DIR__.'/cache','candidate_data_dir'=>__DIR__.'/profiles',
'candidate_retention_days'=>30,'candidate_privacy_version'=>privacy_terms()['version'],
'candidate_hash_salt'=>str_repeat('synthetic',4),'candidate_origins'=>'https://staging.ctrl-up.ro',
'privacy_policy'=>['approved_version'=>privacy_terms()['version'],'effective_date'=>'2025-01-01',
'controller'=>'test','address'=>'test','hosting'=>'test','transfers'=>'test','provider_retention'=>'test'],
'composer_autoload'=>__DIR__.'/transport.php',
'smtp'=>['host'=>'test.invalid','username'=>'test@example.org','password'=>'synthetic'],"""))
        assert upload(url,compressed,True)[1]['cv_sharing']['status']=='sent'
        assert upload(url,compressed,True)[1]['cv_sharing']['status']=='duplicate'
        assert (directory/'sent').read_bytes()==compressed
        (directory/'fail').touch()
        status,result=upload(url,document(PROFILES[1]),True)
        assert status==200 and result['ok'] and result['cv_sharing']['status']=='unconfirmed'
        config.write_text(config.read_text().replace("getenv('CV_TEST_MOCK')","getenv('CV_TEST_MOCK').'fail'"))
        assert upload(url,compressed)[0] in [502,503]
        cache = directory/'cache'
        cache.mkdir(mode=0o700)
        now = int(time.time())
        job = dict(id='test-1', title='Network Engineer', company='Synthetic Ltd', location='Romania',
                   link='https://example.invalid/job', source='Jooble', category='networking')
        (cache/'jooble-listings.json').write_text(json.dumps({'categories': {'networking': {
            'jobs': [job], 'fetchedAt': now, 'expiresAt': now+3600}}}))
        form = dict(selectedOpportunityCategory='networking', selectedOpportunityId=job['id'],
                    selectedOpportunityUrl=job['link'], selectedOpportunityTitle='Untrusted',
                    fullName='Synthetic Test', email='test@example.invalid', currentRole='Engineer',
                    currentLocation='Test', additionalSkills='Routing, Python', yearsOfExperience='3',
                    registrationConsent='1', privacyVersion=VERSION)
        status, receipt = upload(f'http://127.0.0.1:{port}/api/candidates/register.php',compressed,fields=form)
        assert status == 201, (status,receipt.get('error'))
        def overview(at):
            code = """
require 'public/api/cv-sharing.php';
define('OPERATIONS_READ',true);
require 'public/api/admin/records.php';
echo json_encode(operationsRecords(cv_config(),['category'=>'','search'=>'','page'=>1,
    'ascending'=>false,'from'=>'','to'=>''],(int)$argv[1]));
"""
            return json.loads(subprocess.check_output(['php','-r',code,str(at)],env=env,cwd=ROOT))
        data = overview(now)
        assert data['count']==2 and data['total']==1
        rows = {r['type']: r for r in data['rows']}
        assert set(rows['SHARED_CV']['details'])=={'Delivery','Consent version'}
        assert rows['JOOBLE']['ref']==receipt['reference']
        details = rows['JOOBLE']['details']
        assert details['additionalSkills']==form['additionalSkills']
        assert details['selectedOpportunityTitle']==job['title'] and 'cv' not in details
        assert overview(now+32*86400)['count']==0
        if '--browser' in sys.argv:
            (directory/'fail').unlink()
            config.write_text(config.read_text().replace("getenv('CV_TEST_MOCK').'fail'", "getenv('CV_TEST_MOCK')"))
            subprocess.run(['node','tests/provider-flows.mjs',str(directory)],env=env,cwd=ROOT,check=True)
        print('PASS Jooble registration and shared-only CV metadata through Operations')
    print('PASS multipart validation, two analysis responses and quota;', 'live Anthropic' if LIVE else 'mock Anthropic')
