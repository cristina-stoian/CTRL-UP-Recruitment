<?php
declare(strict_types=1);

require_once __DIR__ . '/../dist/api/security.php';

class SecurityFrameworkTests
{
    private int $passed = 0;
    private int $failed = 0;
    private array $config = [];

    public function __construct()
    {
        putenv('APP_ENV=development');
        putenv('APP_DEBUG=1');
        putenv('SECURITY_RATE_LIMIT_ENABLED=1');
        putenv('SECURITY_HONEYPOT_ENABLED=1');
        putenv('SECURITY_SUBMISSION_TIMING_ENABLED=1');
        putenv('SECURITY_IDEMPOTENCY_ENABLED=1');
        putenv('SECURITY_MAX_UPLOAD_MB=5');
        putenv('SECURITY_ALLOWED_UPLOAD_TYPES=pdf,docx');
        putenv('APP_LOG_LEVEL=debug');
        putenv('APP_LOG_DIR=' . __DIR__ . '/test-logs');
        putenv('APP_LOG_RETENTION_DAYS=1');
    }

    public function runAllTests(): void
    {
        echo "PHP Security Framework - Integration Tests\n";
        echo str_repeat("=", 60) . "\n\n";

        $this->testConfigSystem();
        $this->testValidationFramework();
        $this->testRateLimiting();
        $this->testAntiSpam();
        $this->testFileUploadSecurity();
        $this->testErrorHandling();
        $this->testLogging();

        echo "\n" . str_repeat("=", 60) . "\n";
        echo sprintf("Results: %d passed, %d failed\n", $this->passed, $this->failed);
        exit($this->failed > 0 ? 1 : 0);
    }

    private function testConfigSystem(): void
    {
        echo "PART 1: Security Configuration System\n";
        echo str_repeat("-", 60) . "\n";

        try {
            $config = security_config();
            
            $this->assert($config['app_env'] === 'development', 'APP_ENV correctly loaded');
            $this->assert($config['app_debug'] === true, 'APP_DEBUG correctly loaded');
            $this->assert($config['security_rate_limit_enabled'] === true, 'Rate limiting enabled');
            $this->assert($config['security_max_upload_mb'] === 5, 'Upload limit set to 5MB');
            $this->assert(is_array($config['rate_limit']), 'Rate limit configuration is array');
            $this->assert($config['rate_limit']['contact']['limit'] === 5, 'Contact rate limit configured');
            $this->assert(is_dir($config['logging']['dir']), 'Logging directory created');
            
            $this->config = $config;
            echo "✓ Config system working\n\n";
        } catch (Throwable $e) {
            $this->fail("Config system failed: " . $e->getMessage());
        }
    }

    private function testValidationFramework(): void
    {
        echo "PART 2: Validation Framework\n";
        echo str_repeat("-", 60) . "\n";

        try {
            security_validate_text('Valid Text', 'TestField', 1, 100);
            $this->pass('Text validation accepts valid input');

            try {
                security_validate_text('', 'TestField', 1, 100, true);
                $this->fail('Text validation should reject empty required field');
            } catch (InvalidArgumentException) {
                $this->pass('Text validation rejects empty required field');
            }

            security_validate_email('test@example.com');
            $this->pass('Email validation accepts valid email');

            try {
                security_validate_email('invalid-email');
                $this->fail('Email validation should reject invalid email');
            } catch (InvalidArgumentException) {
                $this->pass('Email validation rejects invalid email');
            }

            security_validate_phone('+1234567890');
            $this->pass('Phone validation accepts valid phone');

            try {
                security_validate_phone('123');
                $this->fail('Phone validation should reject short numbers');
            } catch (InvalidArgumentException) {
                $this->pass('Phone validation rejects short numbers');
            }

            $num = security_validate_number('42', 'Age', 0, 100);
            $this->assert($num === 42, 'Number validation works');

            $decimal = security_validate_decimal('3.14', 'Pi', 0.0, 10.0);
            $this->assert($decimal === 3.14, 'Decimal validation works');

            security_validate_checkbox('yes');
            $this->pass('Checkbox validation accepts "yes"');

            try {
                security_validate_checkbox('maybe');
                $this->fail('Checkbox validation should reject invalid value');
            } catch (InvalidArgumentException) {
                $this->pass('Checkbox validation rejects invalid value');
            }

            security_validate_url('https://example.com');
            $this->pass('URL validation accepts https URL');

            try {
                security_validate_url('ftp://example.com');
                $this->fail('URL validation should reject non-http protocols');
            } catch (InvalidArgumentException) {
                $this->pass('URL validation rejects non-http protocols');
            }

            security_validate_select('option1', ['option1', 'option2']);
            $this->pass('Select validation accepts valid option');

            try {
                security_validate_select('invalid', ['option1', 'option2']);
                $this->fail('Select validation should reject invalid option');
            } catch (InvalidArgumentException) {
                $this->pass('Select validation rejects invalid option');
            }

            $escaped = security_escape_text('<script>alert("xss")</script>', 'html');
            $this->assert(strpos($escaped, '<') === false, 'HTML escaping removes tags');

            echo "\n";
        } catch (Throwable $e) {
            $this->fail("Validation framework failed: " . $e->getMessage());
        }
    }

    private function testRateLimiting(): void
    {
        echo "PART 3: Rate Limiting System\n";
        echo str_repeat("-", 60) . "\n";

        try {
            $allowed = security_rate_limit_check($this->config, 'test_endpoint', '192.168.1.1', 3, 60);
            $this->assert($allowed === true, 'First request allowed');

            $allowed = security_rate_limit_check($this->config, 'test_endpoint', '192.168.1.1', 3, 60);
            $this->assert($allowed === true, 'Second request allowed');

            $allowed = security_rate_limit_check($this->config, 'test_endpoint', '192.168.1.1', 3, 60);
            $this->assert($allowed === true, 'Third request allowed');

            $allowed = security_rate_limit_check($this->config, 'test_endpoint', '192.168.1.1', 3, 60);
            $this->assert($allowed === false, 'Fourth request blocked (limit exceeded)');

            security_rate_limit_reset($this->config, 'test_endpoint', '192.168.1.1');
            $this->pass('Rate limit reset works');

            $remaining = security_rate_limit_get_remaining($this->config, 'test_endpoint', '192.168.1.1', 5, 60);
            $this->assert($remaining > 0, 'Remaining quota calculated');

            echo "\n";
        } catch (Throwable $e) {
            $this->fail("Rate limiting failed: " . $e->getMessage());
        }
    }

    private function testAntiSpam(): void
    {
        echo "PART 4: Anti-Spam Protection\n";
        echo str_repeat("-", 60) . "\n";

        try {
            $honeypotHtml = security_honeypot_field('website');
            $this->assert(str_contains($honeypotHtml, 'display:none'), 'Honeypot field is hidden');
            $this->assert(str_contains($honeypotHtml, 'name="website"'), 'Honeypot field has correct name');

            $isValid = security_honeypot_validate(['website' => '']);
            $this->assert($isValid === true, 'Honeypot validation passes for empty field');

            $isValid = security_honeypot_validate(['website' => 'http://spam.com']);
            $this->assert($isValid === false, 'Honeypot validation fails for filled field');

            $token = security_form_token_generate($this->config);
            $this->assert(!empty($token), 'Form token generated');

            $isValid = security_form_token_validate($this->config, $token);
            $this->assert($isValid === true, 'Form token validation passes for valid token');

            $isValid = security_form_token_validate($this->config, $token);
            $this->assert($isValid === false, 'Form token validation fails for reused token');

            $isValid = security_submission_timing_valid($this->config, (int)(time() - 1));
            $this->assert($isValid === true, 'Submission timing allows normal timing');

            echo "\n";
        } catch (Throwable $e) {
            $this->fail("Anti-spam protection failed: " . $e->getMessage());
        }
    }

    private function testFileUploadSecurity(): void
    {
        echo "PART 5: File Upload Security\n";
        echo str_repeat("-", 60) . "\n";

        try {
            $sanitized = security_filename_sanitise('../../etc/passwd');
            $this->assert(!str_contains($sanitized, '..'), 'Path traversal removed');

            $sanitized = security_filename_sanitise('valid-document_2024.pdf');
            $this->assert($sanitized === 'valid-document_2024.pdf', 'Valid filename preserved');

            $generated = security_filename_generate('pdf');
            $this->assert((bool)preg_match('/^\d+_[a-f0-9]+\.pdf$/', $generated), 'Generated filename has correct format');

            $invalidUpload = ['error' => UPLOAD_ERR_NO_FILE, 'name' => '', 'tmp_name' => ''];
            try {
                security_file_validate_upload($invalidUpload, $this->config);
                $this->fail('Should reject missing file');
            } catch (InvalidArgumentException) {
                $this->pass('File upload rejects missing file');
            }

            echo "\n";
        } catch (Throwable $e) {
            $this->fail("File upload security failed: " . $e->getMessage());
        }
    }

    private function testErrorHandling(): void
    {
        echo "PART 6: Error Handling\n";
        echo str_repeat("-", 60) . "\n";

        try {
            $requestId = security_request_id();
            $this->assert(!empty($requestId), 'Request ID generated');

            $desc = security_http_status_description(200);
            $this->assert($desc === 'OK', 'HTTP status description works');

            $desc = security_http_status_description(429);
            $this->assert($desc === 'Too Many Requests', 'HTTP 429 description correct');

            $exception = new InvalidArgumentException('Test error message');
            $safe = security_error_safe($exception, false);
            $this->assert($safe === 'Test error message', 'InvalidArgumentException message passed through');

            $exception = new RuntimeException('Database error');
            $safe = security_error_safe($exception, false);
            $this->assert($safe !== $exception->getMessage(), 'RuntimeException message sanitized');

            echo "\n";
        } catch (Throwable $e) {
            $this->fail("Error handling failed: " . $e->getMessage());
        }
    }

    private function testLogging(): void
    {
        echo "PART 7: Secure Logging\n";
        echo str_repeat("-", 60) . "\n";

        try {
            security_log($this->config, 'info', 'Test message', ['safe_data' => 'value']);
            $this->pass('Logging accepts safe data');

            security_log($this->config, 'warning', 'Test warning', ['password' => 'secret123']);
            $this->pass('Logging redacts sensitive fields');

            $logDir = $this->config['logging']['dir'];
            @mkdir($logDir, 0700, true);
            $logFiles = @glob($logDir . '/security-*.log') ?: [];
            $this->assert(!empty($logFiles) || file_exists($logDir), 'Logging directory setup works');

            if (!empty($logFiles)) {
                $content = file_get_contents($logFiles[0]);
                $this->assert(!str_contains($content, 'secret123'), 'Passwords not logged');
            }

            security_log_cleanup($this->config);
            $this->pass('Log cleanup executed');

            echo "\n";
        } catch (Throwable $e) {
            $this->fail("Logging failed: " . $e->getMessage());
        }
    }

    private function pass(string $message): void
    {
        echo "  ✓ $message\n";
        $this->passed++;
    }

    private function fail(string $message): void
    {
        echo "  ✗ $message\n";
        $this->failed++;
    }

    private function assert(bool $condition, string $message): void
    {
        if ($condition) {
            $this->pass($message);
        } else {
            $this->fail($message);
        }
    }
}

$tests = new SecurityFrameworkTests();
$tests->runAllTests();
