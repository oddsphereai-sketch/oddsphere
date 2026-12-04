/** Two exact original R9 numeric receipts observed in bundled and Node
 * runtimes. These are compatibility identities, never replacement values.
 * Every field is matched literally; unknown variants are refused. */
import {createHash} from 'node:crypto';
const pairs=JSON.parse(String.raw`[
  {
    "objectSha256": "4935c324a9b1a52e7ee3e563bbafefbea4bd7b88ffa823673a3a4a19ef20c224",
    "head": {
      "release": "cbb_conditional_winning_margin_2026_11_30_r1_native_strata",
      "fitHeadSha256": "bbe6c3c4c65f8f13332dc2da4a4a36de797d7bc858d47de294d6ca687e110f59",
      "coefficients": [
        -0.06027107472243418,
        0.1526241696534356,
        -0.02906081733799124
      ],
      "covariance": [
        [
          0.07940304871298055,
          -0.0012246774862146666,
          -0.10890706818939085
        ],
        [
          -0.001224677486214679,
          0.05663690804498885,
          0.004233088621433759
        ],
        [
          -0.10890706818939085,
          0.004233088621433741,
          0.18453017352142292
        ]
      ],
      "trainingGames": 190
    }
  },
  {
    "objectSha256": "85bbf89ff2a5c39471547287c17b1eab37ba93ae26614c4f4752a0db225ab87c",
    "head": {
      "release": "cbb_conditional_winning_margin_2026_11_30_r1_native_strata",
      "fitHeadSha256": "bbe6c3c4c65f8f13332dc2da4a4a36de797d7bc858d47de294d6ca687e110f59",
      "coefficients": [
        -0.06027107472243418,
        0.1526241696534356,
        -0.029060817337991242
      ],
      "covariance": [
        [
          0.07940304871298055,
          -0.0012246774862146666,
          -0.10890706818939083
        ],
        [
          -0.001224677486214679,
          0.05663690804498885,
          0.004233088621433759
        ],
        [
          -0.10890706818939083,
          0.004233088621433741,
          0.18453017352142292
        ]
      ],
      "trainingGames": 190
    }
  }
]`) as {objectSha256:string;head:unknown}[];
function canonical(v:unknown):unknown{return Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b)).map(([k,x])=>[k,canonical(x)])):v;}
const sha=(v:unknown)=>createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex');
export function isKnownCbbR9ObjectSha256(value:unknown):value is string{return typeof value==='string'&&pairs.some(p=>p.objectSha256===value);}
export function isKnownCbbR9NumericReceipt(value:{objectSha256:unknown;head:unknown}){return pairs.some(p=>p.objectSha256===value.objectSha256&&sha(p.head)===sha(value.head));}
