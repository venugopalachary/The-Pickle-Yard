<?php
/**
 * Optional PHP 8.1+ booking endpoint. Disabled in client config by default.
 * Requires ext-curl, a server-side Supabase URL + service-role key, and optionally
 * a configured outgoing mail transport. Never store secrets in public files.
 */
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function respond(int $status, array $payload): never {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES);
    exit;
}
function fail(int $status, string $message): never {
    respond($status, ['ok' => false, 'error' => $message]);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    fail(405, 'Use POST.');
}
if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) {
    fail(415, 'Expected JSON.');
}
if (isset($_SERVER['HTTP_SEC_FETCH_SITE']) && $_SERVER['HTTP_SEC_FETCH_SITE'] === 'cross-site') {
    fail(403, 'Cross-site submission is not allowed.');
}
$allowedOrigin = rtrim((string)getenv('PICKLE_ALLOWED_ORIGIN'), '/');
$origin = rtrim($_SERVER['HTTP_ORIGIN'] ?? '', '/');
if ($allowedOrigin !== '' && $origin !== '' && !hash_equals($allowedOrigin, $origin)) {
    fail(403, 'Invalid origin.');
}
$raw = file_get_contents('php://input', false, null, 0, 8193);
if ($raw === false || strlen($raw) > 8192) {
    fail(413, 'Request too large.');
}
try {
    $data = json_decode($raw, true, 32, JSON_THROW_ON_ERROR);
} catch (JsonException $e) {
    fail(400, 'Invalid JSON.');
}
if (!is_array($data)) fail(400, 'Invalid booking.');
foreach (['name','phone','playDate','timeSlot','trap'] as $key) {
    if (!isset($data[$key]) || !is_string($data[$key])) fail(400, 'Invalid booking details.');
}
if ($data['trap'] !== '') fail(400, 'Unable to accept this request.');
$name = trim($data['name']);
if (strlen($name) < 2 || strlen($name) > 240 || preg_match('/[\r\n\x00-\x1F]/', $name)) {
    fail(422, 'Enter a valid name.');
}
if (function_exists('mb_strlen') && mb_strlen($name, 'UTF-8') > 80) fail(422, 'Name is too long.');
if (strlen($data['phone']) > 20) fail(422, 'Enter a valid mobile number.');
$phone = preg_replace('/\D/', '', $data['phone']);
if (strlen($phone) === 12 && str_starts_with($phone, '91')) $phone = substr($phone, 2);
if (strlen($phone) === 11 && str_starts_with($phone, '0')) $phone = substr($phone, 1);
if (!preg_match('/^[6-9]\d{9}$/D', $phone)) fail(422, 'Enter a valid 10-digit Indian mobile number.');
$zone = new DateTimeZone('Asia/Kolkata');
$now = new DateTimeImmutable('now', $zone);
$date = $data['playDate'];
$day = DateTimeImmutable::createFromFormat('!Y-m-d', $date, $zone);
if (!$day || $day->format('Y-m-d') !== $date || $date < $now->format('Y-m-d') || $date > $now->modify('+14 days')->format('Y-m-d')) {
    fail(422, 'Pick a day in the next two weeks.');
}
$slot = $data['timeSlot'];
if (!preg_match('/^(0[6-9]|1[0-9]|2[0-2]):00$/D', $slot)) fail(422, 'Pick a valid time.');
if ($date === $now->format('Y-m-d') && (int)substr($slot,0,2) <= (int)$now->format('H')) {
    fail(422, 'That time has already passed.');
}
$players = $data['players'] ?? null;
$trial = $data['freeTrial'] ?? null;
if (!is_int($players) || $players < 2 || $players > 4 || !is_bool($trial)) fail(422, 'Invalid player or trial selection.');

$url = rtrim((string)getenv('PICKLE_SUPABASE_URL'), '/');
$key = (string)getenv('PICKLE_SUPABASE_SERVICE_ROLE_KEY');
if (!filter_var($url, FILTER_VALIDATE_URL) || !str_starts_with($url, 'https://') || $key === '' || !function_exists('curl_init')) {
    fail(503, 'Online booking is not configured. Please call the court.');
}
$row = [
    'name' => $name, 'phone' => $phone, 'play_date' => $date,
    'time_slot' => $slot, 'players' => $players, 'free_trial' => $trial,
];
$curl = curl_init($url . '/rest/v1/booking_requests');
curl_setopt_array($curl, [
    CURLOPT_POST => true,
    CURLOPT_HTTPHEADER => [
        'Content-Type: application/json',
        'Accept: application/json',
        'apikey: ' . $key,
        'Authorization: Bearer ' . $key,
        'Prefer: return=minimal',
    ],
    CURLOPT_POSTFIELDS => json_encode($row, JSON_THROW_ON_ERROR),
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_CONNECTTIMEOUT => 5,
    CURLOPT_TIMEOUT => 11,
    CURLOPT_FOLLOWLOCATION => false,
]);
$result = curl_exec($curl);
$code = (int)curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
curl_close($curl);
if ($result === false || $code < 200 || $code >= 300) {
    error_log('Pickle Yard booking save failed. HTTP status: ' . $code);
    fail(502, 'We could not save your request. Please call the court.');
}
// Saving is the authoritative success. A mail failure does not create a false
// failed booking response (which could prompt the visitor to submit twice).
$owner = (string)getenv('PICKLE_OWNER_EMAIL');
$from = (string)getenv('PICKLE_MAIL_FROM');
$mailAccepted = false;
if (filter_var($owner, FILTER_VALIDATE_EMAIL) && filter_var($from, FILTER_VALIDATE_EMAIL)) {
    $body = implode("\n", [
        'New slot booking request', 'Name: ' . $name, 'Phone: ' . $phone,
        'Date: ' . $date, 'Time: ' . $slot . ' IST',
        'Players: ' . $players, 'Free trial: ' . ($trial ? 'Yes' : 'No')
    ]);
    $mailAccepted = @mail($owner, 'New slot booking request', $body, ['From' => $from, 'Content-Type' => 'text/plain; charset=UTF-8']);
    if (!$mailAccepted) error_log('Pickle Yard owner notification not accepted by mail transport.');
}
respond(201, ['ok' => true, 'notificationAccepted' => $mailAccepted]);
