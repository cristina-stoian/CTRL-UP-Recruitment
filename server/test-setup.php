#!/usr/bin/env php
<?php
declare(strict_types=1);

require_once __DIR__ . '/../dist/api/google-calendar.php';

ini_set('display_errors', '1');
error_reporting(E_ALL);

echo "================================\n";
echo "CtrlUp Google Calendar Setup Test\n";
echo "================================\n\n";

$tests = [];
$passed = 0;
$failed = 0;

function test($name, callable $fn): void
{
    global $tests, $passed, $failed;
    echo "Testing: $name... ";
    try {
        $fn();
        echo "✓ PASS\n";
        $passed++;
    } catch (Exception $e) {
        echo "✗ FAIL: " . $e->getMessage() . "\n";
        $failed++;
    }
}

// Test 1: PHP Version
test('PHP version >= 8.1', function () {
    $version = phpversion();
    if (version_compare($version, '8.1', '<')) {
        throw new Exception("PHP $version is too old");
    }
});

// Test 2: Required Extensions
test('Required PHP extensions', function () {
    $required = ['curl', 'fileinfo', 'openssl', 'json'];
    foreach ($required as $ext) {
        if (!extension_loaded($ext)) {
            throw new Exception("Missing extension: $ext");
        }
    }
});

// Test 3: Google API Client Library
test('Google API Client Library installed', function () {
    $autoload = realpath(__DIR__ . '/../server/vendor/autoload.php');
    if (!$autoload || !is_file($autoload)) {
        throw new Exception('Composer dependencies not installed');
    }
    require_once $autoload;
    if (!class_exists('Google\Client')) {
        throw new Exception('Google\Client not found');
    }
});

// Test 4: Configuration Files
test('ctrlup-config.php exists', function () {
    $paths = [
        realpath(__DIR__ . '/../../ctrlup-config.php'),
        realpath(__DIR__ . '/../ctrlup-config.php'),
    ];
    $found = false;
    foreach ($paths as $config) {
        if ($config && is_file($config)) {
            $found = true;
            break;
        }
    }
    if (!$found) {
        throw new Exception('ctrlup-config.php not found');
    }
});

// Test 5: .env variables
test('.env variables can be read', function () {
    $googleId = getenv('GOOGLE_CLIENT_ID');
    if (!$googleId) {
        throw new Exception('GOOGLE_CLIENT_ID not set');
    }
});

// Test 6: Google Calendar Config Function
test('google_calendar_config() function', function () {
    $config = google_calendar_config();
    if ($config !== null && !is_array($config)) {
        throw new Exception('Expected array or null');
    }
});

// Test 7: Booking Config Function
test('booking_config() function', function () {
    $config = booking_config();
    if ($config !== null && !is_array($config)) {
        throw new Exception('Expected array or null');
    }
});

// Test 8: Private Directory Permissions
test('Private directory permissions', function () {
    try {
        $settings = recruitment_settings();
        $dir = $settings['data_dir'];
        if (!is_dir($dir)) {
            throw new Exception("Directory does not exist: $dir");
        }
        $perms = fileperms($dir) & 0777;
        if ($perms !== 0700 && $perms !== 0755) {
            echo "\n  Warning: Permissions are " . substr(sprintf('%o', $perms), -3) . ", expected 700";
        }
    } catch (RuntimeException $e) {
        throw new Exception("Cannot access private storage: " . $e->getMessage());
    }
});

// Test 9: SQLite Database Creation
test('SQLite database schema', function () {
    try {
        $settings = recruitment_settings();
        $db = booking_db($settings);
        $result = $db->query('SELECT name FROM sqlite_master WHERE type="table" AND name="bookings"');
        if (!$result || !$result->fetch()) {
            throw new Exception('bookings table not created');
        }
    } catch (Throwable $e) {
        throw new Exception('Database error: ' . $e->getMessage());
    }
});

// Test 10: ID Generation Functions
test('booking_generate_id() function', function () {
    $id = booking_generate_id();
    if (!preg_match('/^BK-[A-F0-9]{24}$/', $id)) {
        throw new Exception("Invalid booking ID format: $id");
    }
});

// Test 11: Token Generation
test('booking_generate_management_token() function', function () {
    $token = booking_generate_management_token();
    if (strlen($token) !== 96) {
        throw new Exception("Invalid token length: " . strlen($token));
    }
});

// Test 12: Token Hashing
test('booking_hash_management_token() function', function () {
    try {
        $settings = recruitment_settings();
        $token = "test-token-123";
        $hash = booking_hash_management_token($token, $settings);
        if (!$hash || strlen($hash) !== 64) {
            throw new Exception("Invalid hash");
        }
    } catch (RuntimeException) {
        throw new Exception("Cannot get settings");
    }
});

// Test 13: Time Zone Handling
test('DateTime and timezone handling', function () {
    $tz = new DateTimeZone('Europe/Bucharest');
    $dt = new DateTime('now', $tz);
    if ($dt->getTimezone()->getName() !== 'Europe/Bucharest') {
        throw new Exception('Timezone not set correctly');
    }
});

// Test 14: API endpoints exist
test('API endpoint files exist', function () {
    $files = [
        __DIR__ . '/../dist/api/booking-manager.php',
        __DIR__ . '/../dist/api/google-oauth-setup.php',
        __DIR__ . '/../server/booking-reminders.php',
    ];
    foreach ($files as $file) {
        if (!is_file($file)) {
            throw new Exception("Missing file: $file");
        }
    }
});

// Test 15: PHP Syntax
test('PHP syntax validation', function () {
    $files = [
        __DIR__ . '/../dist/api/google-calendar.php',
        __DIR__ . '/../dist/api/booking-manager.php',
        __DIR__ . '/../dist/api/google-oauth-setup.php',
        __DIR__ . '/../server/booking-reminders.php',
    ];
    foreach ($files as $file) {
        $output = shell_exec("php -l " . escapeshellarg($file) . " 2>&1");
        if (strpos($output, 'No syntax errors') === false) {
            throw new Exception("Syntax error in $file: $output");
        }
    }
});

echo "\n================================\n";
echo "Test Results\n";
echo "================================\n";
echo "Passed: $passed\n";
echo "Failed: $failed\n";
echo "Total:  " . ($passed + $failed) . "\n";

if ($failed === 0) {
    echo "\n✓ All tests passed!\n";
    echo "\nNext steps:\n";
    echo "1. Set GOOGLE_CLIENT_SECRET in .env\n";
    echo "2. Set GOOGLE_REDIRECT_URI in .env\n";
    echo "3. Visit /api/google-oauth-setup.php?action=auth-url\n";
    echo "4. Follow OAuth authorization flow\n";
    echo "5. Store the refresh token\n";
    echo "6. Set BOOKING_ENABLED=true\n";
    exit(0);
} else {
    echo "\n✗ Some tests failed. Please fix the issues above.\n";
    exit(1);
}
