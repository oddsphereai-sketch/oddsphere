"""Offline predeclared domain Total location/uncertainty; never a public writer."""
import hashlib
import json
import math
import re
import statistics
from datetime import datetime

RELEASE = 'cfb_domain_total_residual_2026_11_29_r1_original_pregame'
CORRECTED_RELEASE = 'cfb_domain_total_residual_2026_11_29_r2_all_original_forecasts'
DOMAINS = ('FBS_both', 'FCS_both', 'mixed')


def clock(value):
    value = value.replace('Z', '+00:00')
    value = re.sub(r'\.(\d+)(?=[+-])', lambda m: '.' + m[1].ljust(6, '0'), value)
    d = datetime.fromisoformat(value)
    if d.tzinfo is None:
        raise ValueError('timezone_required')
    return d.timestamp()


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(',', ':'), allow_nan=False).encode()).hexdigest()


def train_rows(rows):
    first = min(clock(r['asOf']) for r in rows if '2026-11-15' <= r['slate'] <= '2026-11-21')
    train = [r for r in rows if '2026-11-06' <= r['slate'] <= '2026-11-14' and clock(r['finalAvailableAt']) < first]
    if len({r['gameId'] for r in train}) != len(train) or not 40 <= len(train) <= 500:
        raise ValueError('training_scope')
    for r in train:
        if r['domain'] not in DOMAINS or not all(math.isfinite(r[k]) for k in ['publishedTotal', 'publishedMargin', 'actualTotal']) or not (
                clock(r['asOf']) <= clock(r['lockedAt']) < clock(r['startAt']) < clock(r['finalAvailableAt'])):
            raise ValueError('invalid_original_training_row')
    return sorted(train, key=lambda r: r['id'])


def fit(rows, input_sha256, release=RELEASE):
    if release not in (RELEASE, CORRECTED_RELEASE):
        raise ValueError('unknown_domain_fit_release')
    train = train_rows(rows)
    models = {}
    for domain in DOMAINS:
        selected = [r for r in train if r['domain'] == domain]
        residuals = [r['actualTotal']-r['publishedTotal'] for r in selected]
        n = len(selected)
        models[domain] = {'n': n, 'fitted': n >= 20,
                          'meanResidual': statistics.mean(residuals) if n >= 20 else None,
                          'sampleVariance': statistics.variance(residuals) if n >= 20 else None}
    core = {'release': release, 'inputSha256': input_sha256, 'trainingIds': [r['id'] for r in train],
            'trainingEnd': max(train, key=lambda r: clock(r['finalAvailableAt']))['finalAvailableAt'], 'models': models}
    return {**core, 'hash': digest(core)}


def score(head, row):
    core = {k: v for k, v in head.items() if k != 'hash'}
    if head['release'] not in (RELEASE, CORRECTED_RELEASE) or digest(core) != head['hash'] or row['id'] in head['trainingIds'] or clock(row['asOf']) <= clock(head['trainingEnd']):
        raise ValueError('head_or_prediction_boundary')
    model = head['models'].get(row['domain'])
    if model is None:
        raise ValueError('unknown_original_domain')
    if not model['fitted']:
        return {'total': row['publishedTotal'], 'margin': row['publishedMargin'], 'applied': False, 'predictiveSd': None}
    total = row['publishedTotal']+model['meanResidual']
    if model['n'] < 20 or model['sampleVariance'] <= 0 or not math.isfinite(total) or total <= abs(row['publishedMargin']):
        raise ValueError('invalid_fitted_total')
    return {'total': total, 'margin': row['publishedMargin'], 'applied': True,
            'predictiveSd': math.sqrt(model['sampleVariance']*(1+1/model['n']))}
