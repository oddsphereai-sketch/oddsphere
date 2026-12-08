"""Offline C12 marginal-law experiment. No database/provider/runtime imports."""
import datetime as dt
import hashlib
import json
import math
import re

RELEASE = 'cbb_integer_residual_2026_11_29_r1_original_mean_scale'


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(',', ':'), allow_nan=False).encode()).hexdigest()


def clock(value):
    normalized = re.sub(r'\.(\d+)(?=[+-]\d\d:\d\d$)', lambda m: '.' + m.group(1).ljust(6, '0'), value.replace('Z', '+00:00'))
    parsed = dt.datetime.fromisoformat(normalized)
    if parsed.tzinfo is None:
        raise ValueError('timezone_required')
    return parsed


def fit(rows, input_sha):
    first = min(clock(r['asOf']) for r in rows if r['slate'] >= '2026-11-22')
    training = sorted((r for r in rows if '2026-11-18' <= r['slate'] <= '2026-11-21'
                       and r['resultStatus'] == 'complete' and clock(r['finalAvailableAt']) < first), key=lambda r: r['gameId'])
    if not 150 <= len(training) <= 256 or len({r['gameId'] for r in training}) != len(training):
        raise ValueError('training_membership')
    for r in training:
        if not clock(r['asOf']) <= clock(r['lockedAt']) < clock(r['startAt']) < clock(r['finalAvailableAt']):
            raise ValueError('training_clock')
    variances = {axis: sum((r['actual' + axis] - r['published' + axis]) ** 2 for r in training) / len(training)
                 for axis in ['Margin', 'Total']}
    if not all(math.isfinite(v) and v > 0 for v in variances.values()):
        raise ValueError('residual_variance')
    core = dict(release=RELEASE, inputSha256=input_sha, trainingIds=[r['gameId'] for r in training],
                trainingEnd=max((r['finalAvailableAt'] for r in training), key=clock), n=len(training), variances=variances)
    return dict(core, hash=digest(core))


def probabilities(mean, sd, threshold, exclude_tie=False):
    if not all(math.isfinite(x) for x in (mean, sd, threshold)) or sd <= 0:
        raise ValueError('nonfinite_law')
    cdf = lambda x: .5 * math.erfc(-(x-mean)/(sd*math.sqrt(2)))
    # First wins strictly ABOVE threshold; integer equality is a push.
    first = .5 * math.erfc((math.floor(threshold)+.5-mean)/(sd*math.sqrt(2)))
    second = cdf(math.ceil(threshold)-.5)
    push = max(0., 1-first-second) if threshold.is_integer() else 0.
    if exclude_tie:
        first, second = first/(first+second), second/(first+second)
        push = 0.
    if abs(first+second+push-1) > 1e-12:
        raise ValueError('probability_mass')
    return dict(first=first, second=second, push=push)


def score(head, row, market, line):
    core = {k:v for k,v in head.items() if k != 'hash'}
    if head['hash'] != digest(core) or head['release'] != RELEASE or row['gameId'] in head['trainingIds'] or clock(row['asOf']) <= clock(head['trainingEnd']):
        raise ValueError('head_or_target')
    axis = 'Total' if market == 'total' else 'Margin'
    threshold = 0. if market == 'moneyline' else -float(line) if market == 'spread' else float(line)
    return probabilities(row['published'+axis], math.sqrt(head['variances'][axis]), threshold, market == 'moneyline')
