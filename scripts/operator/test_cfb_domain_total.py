import copy
import unittest
from cfb_domain_total import fit, score, train_rows


class DomainTotalTests(unittest.TestCase):
    def rows(self):
        rows = [{'id': i+1, 'gameId': i+1, 'domain': 'FBS_both' if i < 25 else 'FCS_both', 'slate': '2026-11-07',
                 'asOf': '2026-11-07T17:00:00Z', 'lockedAt': '2026-11-07T17:01:00Z', 'startAt': '2026-11-07T18:00:00Z',
                 'finalAvailableAt': '2026-11-07T22:00:00Z', 'publishedTotal': 50., 'publishedMargin': 4.,
                 'actualTotal': 50.+(2 if i < 25 else -4)+(-.1 if i % 2 else .1)} for i in range(50)]
        return rows+[dict(rows[0], id=100, gameId=100, slate='2026-11-15', asOf='2026-11-15T17:00:00Z')]

    def test_training_moments_and_margin_preservation(self):
        rows = self.rows(); before = copy.deepcopy(rows); head = fit(rows, 'a'*64)
        self.assertEqual(rows, before)
        self.assertAlmostEqual(head['models']['FBS_both']['meanResidual'], 2.004)
        self.assertAlmostEqual(head['models']['FCS_both']['meanResidual'], -4.004)
        self.assertEqual(score(head, rows[-1])['margin'], rows[-1]['publishedMargin'])
        self.assertFalse(score(head, dict(rows[-1], domain='mixed'))['applied'])

    def test_future_poison_late_final_and_checksum(self):
        rows = self.rows(); baseline = fit(rows, 'a'*64)
        rows[-1]['actualTotal'] = object()
        self.assertEqual(fit(rows, 'a'*64), baseline)
        rows[0]['finalAvailableAt'] = '2026-11-15T18:00:00+01:00'
        self.assertEqual(len(train_rows(rows)), 49)
        with self.assertRaises(ValueError):
            score(dict(baseline, release='different'), rows[-1])
        with self.assertRaises(ValueError):
            score(baseline, rows[1])


if __name__ == '__main__':
    unittest.main()
