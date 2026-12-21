import copy
import math
import unittest
from integer_residual import probabilities,fit,score,digest,clock

class Tests(unittest.TestCase):
    def test_contract_orientation_and_push(self):
        self.assertEqual(clock("2026-11-19T01:51:49.45+00:00"),clock("2026-11-19T01:51:49.450000+00:00"))
        p=probabilities(3.,12.,3.)
        self.assertAlmostEqual(p['first'],p['second'])
        self.assertGreater(p['push'],0)
        self.assertAlmostEqual(sum(p.values()),1.)
        self.assertEqual(probabilities(3.,12.,3.5)['push'],0)
        self.assertGreater(probabilities(3.,12.,0.,True)['first'],.5)
        self.assertEqual(probabilities(3.,12.,0.,True)['push'],0)
        reflected=probabilities(-3.,12.,-3.5)
        self.assertAlmostEqual(reflected['first'],probabilities(3.,12.,3.5)['second'])
        with self.assertRaises(ValueError):probabilities(0.,0.,0.)
    def test_training_and_target_exclusion(self):
        row=dict(gameId=0,slate='2026-11-18',asOf='2026-11-18T00:00:00Z',lockedAt='2026-11-18T01:00:00Z',startAt='2026-11-18T02:00:00Z',finalAvailableAt='2026-11-18T05:00:00Z',resultStatus='complete',publishedMargin=2.,publishedTotal=150.,actualMargin=5.,actualTotal=154.)
        rows=[dict(row,gameId=i) for i in range(180)]
        target=dict(row,gameId=500,slate='2026-11-22',asOf='2026-11-22T00:00:00Z')
        before=digest(rows+[target]);head=fit(rows+[target],'a'*64)
        self.assertEqual(head['variances'],{'Margin':9.,'Total':16.})
        poisoned=dict(target,actualMargin=float('nan'),actualTotal=float('inf'))
        self.assertEqual(fit(rows+[poisoned],'a'*64),head)
        later=dict(rows[0],finalAvailableAt='2026-11-23T00:00:00Z')
        self.assertEqual(fit([later]+rows[1:]+[target],'a'*64)['n'],179)
        self.assertGreater(score(head,target,'spread',-1.5)['first'],.5)
        with self.assertRaises(ValueError):score(head,row,'moneyline',0.)
        tampered=copy.deepcopy(head);tampered['variances']['Margin']=1.
        with self.assertRaises(ValueError):score(tampered,target,'moneyline',0.)
        self.assertEqual(before,digest(rows+[target]))

if __name__ == '__main__':unittest.main()
