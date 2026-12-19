<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Endast POST tillåts.']);
    exit;
}

$raw = file_get_contents('php://input');
$data = json_decode($raw ?: '', true);
$answers = is_array($data['answers'] ?? null) ? $data['answers'] : [];

$weights = ['yes' => 100, 'partial' => 50, 'no' => 0];
$total = 0;
$count = 0;
$recommendations = [];

foreach ($answers as $questionId => $value) {
    if (!array_key_exists($value, $weights)) {
        continue;
    }
    $total += $weights[$value];
    $count++;
    if ($value !== 'yes') {
        $recommendations[] = "Förbättra rutinen för {$questionId}.";
    }
}

$score = $count > 0 ? (int) round($total / $count) : 0;
$riskLevel = $score >= 75 ? 'Låg' : ($score >= 45 ? 'Medel' : 'Hög');

echo json_encode([
    'score' => $score,
    'riskLevel' => $riskLevel,
    'recommendations' => $recommendations,
], JSON_UNESCAPED_UNICODE);