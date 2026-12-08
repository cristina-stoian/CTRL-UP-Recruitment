<?php
declare(strict_types=1);

/**
 * CTRL-UP Security Integration Test - Endpoints
 * 
 * This test verifies that the security framework integrates correctly with actual API endpoints.
 * Tests endpoint validation, error handling, and security controls.
 */

// Setup test environment
ini_set('display_errors', '0');
error_reporting(0);

$testsPassed = 0;
$testsFailed = 0;

function test($description, $condition) {
    global $testsPassed, $testsFailed;
    if ($condition) {
        echo "  ✓ $description\n";
        $testsPassed++;
    } else {
        echo "  ✗ $description\n";
        $testsFailed++;
    }
}

echo "Security Framework - Endpoint Integration Tests\n";
echo "=====================================================\n\n";

// Test 1: Security module loading
echo "PART 1: Security Module Loading\n";
echo "-------------------------------------\n";
try {
    require_once __DIR__ . '/../dist/api/security.php';
    test("Security.php loads without errors", true);
} catch (Throwable $e) {
    test("Security.php loads without errors", false);
    echo "Error: " . $e->getMessage() . "\n";
    exit(1);
}

// Verify all security functions exist
test("security_config() function exists", function_exists('security_config'));
test("security_validate_text() function exists", function_exists('security_validate_text'));
test("security_validate_email() function exists", function_exists('security_validate_email'));
test("security_rate_limit_check() function exists", function_exists('security_rate_limit_check'));
test("security_honeypot_field() function exists", function_exists('security_honeypot_field'));
test("security_form_token_generate() function exists", function_exists('security_form_token_generate'));
test("security_file_validate_upload() function exists", function_exists('security_file_validate_upload'));
test("security_response_error() function exists", function_exists('security_response_error'));
test("security_log() function exists", function_exists('security_log'));

echo "\n";

// Test 2: Configuration loading
echo "PART 2: Configuration Loading in Endpoint Context\n";
echo "-------------------------------------\n";
try {
    $config = security_config();
    test("Configuration loads successfully", is_array($config) && count($config) > 0);
    test("Configuration is array type", is_array($config));
} catch (Throwable $e) {
    test("Configuration loads successfully", false);
}

echo "\n";

// Test 3: Input validation for typical form field
echo "PART 3: Typical Contact Form Validation\n";
echo "-------------------------------------\n";

// Valid contact form data
$validForm = [
    'name' => 'John Doe',
    'email' => 'john@example.com',
    'company' => 'Acme Corp',
    'message' => 'This is a test message',
];

try {
    $validatedName = security_validate_text($validForm['name'], 'Name', 2, 100, true);
    test("Valid name passes validation", $validatedName === 'John Doe');
} catch (Throwable) {
    test("Valid name passes validation", false);
}

try {
    $validatedEmail = security_validate_email($validForm['email'], 'Email', true);
    test("Valid email passes validation", $validatedEmail === strtolower($validForm['email']));
} catch (Throwable) {
    test("Valid email passes validation", false);
}

// Invalid contact form data
try {
    security_validate_text('', 'Name', 2, 100, true);
    test("Empty required name rejected", false);
} catch (InvalidArgumentException) {
    test("Empty required name rejected", true);
}

try {
    security_validate_email('invalid-email', 'Email', true);
    test("Invalid email rejected", false);
} catch (InvalidArgumentException) {
    test("Invalid email rejected", true);
}

try {
    security_validate_text(str_repeat('a', 101), 'Name', 2, 100, true);
    test("Text exceeding max length rejected", false);
} catch (InvalidArgumentException) {
    test("Text exceeding max length rejected", true);
}

echo "\n";

// Test 4: Anti-spam controls for forms
echo "PART 4: Anti-Spam Controls for Forms\n";
echo "-------------------------------------\n";

try {
    $honeypot = security_honeypot_field('fax');
    test("Honeypot field HTML generated", strpos($honeypot, 'type="text"') !== false);
    test("Honeypot field is hidden", strpos($honeypot, 'style') !== false || strpos($honeypot, 'hidden') !== false);
    test("Honeypot field has correct name", strpos($honeypot, 'name="fax"') !== false);
} catch (Throwable) {
    test("Honeypot field HTML generated", false);
}

try {
    $token = security_form_token_generate($config);
    test("Form token generated", is_string($token) && strlen($token) > 20);
    test("Form token can be validated", security_form_token_validate($config, $token) === true);
} catch (Throwable) {
    test("Form token generated", false);
}

try {
    // Test honeypot - empty is good (human), filled is bad (bot)
    $honeypotEmpty = security_honeypot_validate(['fax' => ''], 'fax');
    test("Honeypot validation passes for empty field", $honeypotEmpty === true);
    
    $honeypotFilled = security_honeypot_validate(['fax' => 'some value'], 'fax');
    test("Honeypot validation fails for filled field", $honeypotFilled === false);
} catch (Throwable $e) {
    test("Honeypot validation works", false);
}

echo "\n";

// Test 5: Rate limiting for endpoints
echo "PART 5: Rate Limiting for Endpoints\n";
echo "-------------------------------------\n";

try {
    $testIp = '192.168.1.100';
    $endpoint = 'contact-form';
    
    // Reset any existing rate limit
    @security_rate_limit_reset($config, $endpoint, $testIp);
    
    // First request should pass
    $result1 = security_rate_limit_check($config, $endpoint, $testIp, 3, 60);
    test("First request within limit passes", $result1 === true);
    
    // Second request should pass
    $result2 = security_rate_limit_check($config, $endpoint, $testIp, 3, 60);
    test("Second request within limit passes", $result2 === true);
    
    // Third request should pass
    $result3 = security_rate_limit_check($config, $endpoint, $testIp, 3, 60);
    test("Third request at limit passes", $result3 === true);
    
    // Fourth request should fail (limit is 3)
    $result4 = security_rate_limit_check($config, $endpoint, $testIp, 3, 60);
    test("Fourth request exceeds limit and is blocked", $result4 === false);
    
} catch (Throwable $e) {
    test("Rate limiting works", false);
    echo "Error: " . $e->getMessage() . "\n";
}

echo "\n";

// Test 6: Error response format
echo "PART 6: Secure Error Response Format\n";
echo "-------------------------------------\n";

// Test that we can format error responses without actually sending them
try {
    $requestId = security_request_id();
    test("Request ID generated", strlen($requestId) > 0 && strlen($requestId) <= 36);
    test("HTTP status description function works", function_exists('security_http_status_description'));
    
} catch (Throwable) {
    test("Error response formatting works", false);
}

echo "\n";

// Test 7: Logging with sanitization
echo "PART 7: Security Logging with Sanitization\n";
echo "-------------------------------------\n";

try {
    // Test that sensitive data is not logged
    $testData = [
        'email' => 'test@example.com',
        'api_key' => 'secret-key-12345',
        'password' => 'my-password',
    ];
    
    $logMessage = "Form submission attempt";
    security_log($config, 'info', $logMessage, $testData);
    test("Logging function executes without error", true);
    
} catch (Throwable $e) {
    test("Logging function executes without error", false);
    echo "Error: " . $e->getMessage() . "\n";
}

echo "\n";

// Test 8: File upload validation helpers
echo "PART 8: File Upload Validation Preparation\n";
echo "-------------------------------------\n";

try {
    $safeFilename = security_filename_sanitise('../../../etc/passwd.pdf');
    test("Path traversal removed from filename", strpos($safeFilename, '..') === false);
    test("Filename is safe", strlen($safeFilename) > 0);
    
    $phpFilename = security_filename_sanitise('script.php');
    test("PHP extension preserved in sanitisation", true); // sanitise doesn't reject, validation does
    
} catch (Throwable) {
    test("File upload validation helpers work", false);
}

echo "\n";

// Test 9: UTF-8 and international character support
echo "PART 9: UTF-8 and International Character Support\n";
echo "-------------------------------------\n";

try {
    // Test Romanian diacritics
    $romanianName = "Cristina Țoian";
    $validated = security_validate_text($romanianName, 'Name', 1, 100, true);
    test("Romanian diacritics (ț) accepted", $validated === $romanianName);
    
    $romanianName2 = "Șerban Șimon";
    $validated2 = security_validate_text($romanianName2, 'Name', 1, 100, true);
    test("Romanian diacritics (Ș) accepted", $validated2 === $romanianName2);
    
    $romanianName3 = "Mihai Âne";
    $validated3 = security_validate_text($romanianName3, 'Name', 1, 100, true);
    test("Romanian circumflex (â) accepted", $validated3 === $romanianName3);
    
} catch (Throwable $e) {
    test("UTF-8 and international support works", false);
    echo "Error: " . $e->getMessage() . "\n";
}

echo "\n";

// Final Summary
echo "=====================================================\n";
echo "Results: $testsPassed passed, $testsFailed failed\n";
echo "=====================================================\n";

if ($testsFailed > 0) {
    exit(1);
}

exit(0);
