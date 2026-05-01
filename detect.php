<?php

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'success' => false,
        'error' => 'Method not allowed. Use POST.',
    ]);
    exit;
}

function respondError(int $status, string $message): void
{
    http_response_code($status);
    echo json_encode([
        'success' => false,
        'error' => $message,
    ]);
    exit;
}

function normalizeNumericArray(array $values): array
{
    $normalized = [];

    foreach ($values as $value) {
        if (is_numeric($value)) {
            $normalized[] = (float) $value;
        }
    }

    return $normalized;
}

function calculateMean(array $data): float
{
    return array_sum($data) / count($data);
}

function calculateStd(array $data, float $mean): float
{
    $variance = array_sum(array_map(
        fn ($value) => ($value - $mean) ** 2,
        $data
    )) / count($data);

    return sqrt($variance);
}

function detectWithZScore(array $data, float $threshold): array
{
    $mean = calculateMean($data);
    $std = calculateStd($data, $mean);

    $results = array_map(
        fn ($value, $index) => [
            'index' => $index,
            'value' => $value,
            'z' => $std > 0 ? ($value - $mean) / $std : 0.0,
            'anomaly' => $std > 0 && abs(($value - $mean) / $std) >= $threshold,
        ],
        $data,
        array_keys($data)
    );

    return [
        'mean' => $mean,
        'std' => $std,
        'results' => $results,
    ];
}

$contentType = $_SERVER['CONTENT_TYPE'] ?? '';
$rawBody = file_get_contents('php://input');
$payload = [];

if (stripos($contentType, 'application/json') !== false) {
    $payload = json_decode($rawBody, true) ?? [];
} else {
    $payload = $_POST;

    if (isset($payload['data']) && is_string($payload['data'])) {
        $decoded = json_decode($payload['data'], true);
        if (json_last_error() === JSON_ERROR_NONE) {
            $payload['data'] = $decoded;
        }
    }
}

$data = $payload['data'] ?? $payload['values'] ?? null;
$threshold = isset($payload['threshold']) ? (float) $payload['threshold'] : 2.0;
$algorithm = strtolower(trim((string) ($payload['algorithm'] ?? 'zscore')));

if (!is_array($data)) {
    respondError(400, 'Invalid payload. Provide a numeric array in "data" or "values".');
}

$data = normalizeNumericArray($data);

if (count($data) < 3) {
    respondError(422, 'At least 3 numeric data points are required.');
}

if ($threshold <= 0) {
    respondError(422, 'Threshold must be greater than 0.');
}

if ($algorithm !== 'zscore') {
    respondError(422, 'Unsupported algorithm. Only "zscore" is available right now.');
}

$analysis = detectWithZScore($data, $threshold);

echo json_encode([
    'success' => true,
    'algorithm' => $algorithm,
    'originalData' => $data,
    'mean' => $analysis['mean'],
    'standardDeviation' => $analysis['std'],
    'threshold' => $threshold,
    'results' => $analysis['results'],
]);
