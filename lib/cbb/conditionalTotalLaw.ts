import {createCbbContextualScoreLaw} from "./contextualScoreLawResearch";
import {createCbbConditionalMarginLaw} from "./conditionalMarginLaw";
import {CBB_CONDITIONAL_OUTCOME_HEAD} from "./conditionalMarginOutcome";
import {createHash} from 'node:crypto';
import type {CbbContextualLatentGaussian} from './contextualScoreLawResearch';
import type {CbbConditionalMarginHead} from './conditionalMarginLaw';
import frozen from './artifacts/conditional-total-r10';
export const CBB_CONDITIONAL_TOTAL_LAW_RELEASE='cbb_conditional_total_law_2026_12_03_r1_native_strata' as const;
export const CBB_CONDITIONAL_TOTAL_AVAILABLE_BY=frozen.availableBy;
export const CBB_CONDITIONAL_TOTAL_OBJECT_SHA256='96e283ed85dcbd82bced41859d1f30ff5bb1f5fb2b0e00e1aaafac16c6b42d3a' as const;
if(createHash('sha256').update(JSON.stringify(frozen)).digest('hex')!==CBB_CONDITIONAL_TOTAL_OBJECT_SHA256)throw Error('CBB Total artifact hash differs');
export const CBB_CONDITIONAL_TOTAL_HEAD=Object.freeze({...frozen.head,coefficients:Object.freeze([...frozen.head.coefficients]),covariance:Object.freeze(frozen.head.covariance.map(r=>Object.freeze([...r]))),hash:frozen.scientificHeadSha256,trainingIds:Object.freeze([...frozen.trainingIds]),calibrationIds:Object.freeze([...frozen.calibrationIds])});
const head=CBB_CONDITIONAL_TOTAL_HEAD;

function cholesky(a:readonly (readonly number[])[]){const L=a.map(r=>r.map(()=>0));for(let i=0;i<a.length;i++)for(let j=0;j<=i;j++){let z=a[i][j];for(let k=0;k<j;k++)z-=L[i][k]*L[j][k];if(i===j){if(!(z>0))throw Error('non_positive_covariance');L[i][j]=Math.sqrt(z);}else L[i][j]=z/L[j][j];}return L;}
const L=cholesky(head.covariance),theta=head.coefficients;
export const components=[-1,1].flatMap(bs=>Array.from({length:4},(_,j)=>[-1,1].map(sign=>theta.map((t,k)=>(t+sign*2*L[k][j])*(head.calibrationMultiplier+bs*Math.sqrt(head.calibrationVariance))))).flat());
export function createCbbConditionalTotalLaw(latent:CbbContextualLatentGaussian,options:{components?:readonly (readonly number[])[];marginHead?:CbbConditionalMarginHead;marginSensitivity?:boolean}={}){
 const original=createCbbContextualScoreLaw(latent),base=createCbbConditionalMarginLaw(original,options.marginHead??CBB_CONDITIONAL_OUTCOME_HEAD),grid=base.pmf(),cells=grid.cells,n=cells.length,cs=options.components??components;
 const groups=new Map<number,number[]>();for(let i=0;i<n;i++)if(cells[i].probability>0){const m=cells[i].home-cells[i].away,indices=groups.get(m)??[];indices.push(i);groups.set(m,indices);}
 const weights=new Float64Array(n),componentMarginals=cs.map(()=>new Map<number,number>()),features=new Float64Array(n*4),groupReceipts:{m:number;mass:number;estimatedL1Error:number}[]=[];
 const baseDerivatives=Array.from({length:3},()=>new Float64Array(n)),gradientMarginals=Array.from({length:3},()=>new Map<number,number>());
 if(options.marginSensitivity){const kernelCells=original.pmf().cells,originalGroups=new Map<number,number[]>();for(let i=0;i<n;i++){const c=kernelCells[i],k=2*(c.home+c.away)+Number(c.home>c.away),g=originalGroups.get(k)??[];g.push(i);originalGroups.set(k,g);}
  for(const indices of originalGroups.values()){indices.sort((i,j)=>kernelCells[i].home-kernelCells[i].away-kernelCells[j].home+kernelCells[j].away);let mass=0,acc=0;for(const i of indices)mass+=kernelCells[i].probability;const psi=new Map<number,number[]>(),mean=[0,0,0];let weightedMass=0;for(const i of indices){const p=kernelCells[i].probability;acc+=p;const u=2*(acc-p/2)/mass-1;psi.set(i,[u,u*u,u*u*u]);weightedMass+=cells[i].probability;for(let j=0;j<3;j++)mean[j]+=cells[i].probability*psi.get(i)![j];}for(let j=0;j<3;j++)mean[j]/=weightedMass;for(const i of indices)for(let j=0;j<3;j++)baseDerivatives[j][i]=cells[i].probability*(psi.get(i)![j]-mean[j]);}
 }
 const sourceError=grid.omittedMassUpperBound+grid.quadratureErrorEstimate+grid.normalizerErrorEstimate+grid.summationRoundoffUpperBound;
 let additionalError=0,maxGroupMassError=0;
 for(const [m,indices]of groups){indices.sort((a,b)=>cells[a].home+cells[a].away-cells[b].home-cells[b].away);let mass=0,acc=0;for(const i of indices)mass+=cells[i].probability;
  const mm=(m/latent.marginSd)**2;for(const i of indices){const p=cells[i].probability;acc+=p;const u=2*(acc-p/2)/mass-1;features.set([u,mm*u,u*u,mm*u*u],i*4);}
  const massDerivatives=baseDerivatives.map(v=>indices.reduce((s,i)=>s+v[i],0)),uDerivatives=Array.from({length:3},()=>new Float64Array(indices.length));
 if(options.marginSensitivity){for(let j=0;j<3;j++){let accumulated=0,probAccumulated=0;indices.forEach((i,a)=>{accumulated+=baseDerivatives[j][i];probAccumulated+=cells[i].probability;uDerivatives[j][a]=2*((accumulated-baseDerivatives[j][i]/2)*mass-(probAccumulated-cells[i].probability/2)*massDerivatives[j])/mass**2;});}}
 let localError=0;
  for(let k=0;k<cs.length;k++){const t=cs[k],logs=indices.map(i=>Math.log(cells[i].probability)+t.reduce((s,v,j)=>s+v*features[i*4+j],0)),max=Math.max(...logs),exp=logs.map(x=>Math.exp(x-max)),Z=exp.reduce((s,v)=>s+v,0);let check=0;
   const scores=options.marginSensitivity?Array.from({length:3},(_,j)=>indices.map((i,a)=>baseDerivatives[j][i]/cells[i].probability+(t[0]+t[1]*mm+2*features[i*4]*(t[2]+t[3]*mm))*uDerivatives[j][a])):[];
   const meanScores=scores.map(v=>v.reduce((s,x,a)=>s+x*exp[a]/Z,0));
   indices.forEach((i,j)=>{const p=exp[j]/Z*mass;weights[i]+=p/cs.length;check+=p;const total=cells[i].home+cells[i].away,map=componentMarginals[k];map.set(total,(map.get(total)??0)+p);if(options.marginSensitivity)for(let z=0;z<3;z++){const dp=p*(massDerivatives[z]/mass+scores[z][j]-meanScores[z])/cs.length,mg=gradientMarginals[z];mg.set(total,(mg.get(total)??0)+dp);}});maxGroupMassError=Math.max(maxGroupMassError,Math.abs(check-mass));
   // Aggregate source error can occur in any stratum. Use that same full
   // estimate per stratum, capped by the stratum's entire possible L1 mass;
   // this avoids a false global exponential bound in negligible tails.
   const a=Math.abs(t[0])+Math.abs(t[1])*mm+Math.abs(t[2])+Math.abs(t[3])*mm;
   const sensitivity=Math.abs(t[0])+Math.abs(t[1])*mm+2*Math.abs(t[2])+2*Math.abs(t[3])*mm;
   const logEstimate=Math.log(Math.max(sourceError,Number.MIN_VALUE))+2*a+Math.log(2+8*sensitivity);
   localError+=Math.min(2*mass+sourceError,logEstimate>700?Infinity:Math.exp(logEstimate))/cs.length;
  }
  additionalError+=localError;groupReceipts.push({m,mass,estimatedL1Error:localError});
 }
 const delta=Float64Array.from(weights,(v,i)=>v-cells[i].probability),extra=additionalError+64*Number.EPSILON*n*cs.length,probCache=new Map<string,ReturnType<typeof base.probabilitiesFast>>();
 if(!Number.isFinite(extra)||extra>=1)throw Error('unresolved_total_numerics');
 function probabilitiesFast(market:'moneyline'|'spread'|'total',line:number|null=null){if(market!=='total')return base.probabilitiesFast(market,line);if(!Number.isFinite(line))throw Error('invalid_line');const key=String(line);const cached=probCache.get(key);if(cached)return cached;const before=base.probabilitiesFast('total',line),p={...before};for(let i=0;i<n;i++){const x=cells[i].home+cells[i].away-line!;p[x>0?'first':x<0?'second':'push']+=delta[i];}if(Math.min(p.first,p.second,p.push)<0||Math.abs(p.first+p.second+p.push-1)>sourceError+extra)throw Error('nonphysical_probabilities');p.quadratureErrorEstimate+=extra;p.errorInterpretation='Original numerical estimates plus stratum-wise conditional reweighting sensitivity, capped by full stratum L1 mass; not certified interval arithmetic. Outside-grid original kernel unchanged.';probCache.set(key,p);return p;}
 function parameterPayoff(line:number,selection:'first'|'second',win:number,loss:number){const pay=(map:Map<number,number>)=>{let value=0;for(const[t,p]of map){const x=t-line;value+=p*(x===0?0:(selection==='first'?x>0:x<0)?win:loss);}return value;};const values=componentMarginals.map(pay),mean=values.reduce((s,v)=>s+v,0)/values.length,variance=values.reduce((s,v)=>s+(v-mean)**2,0)/values.length;const gradient=gradientMarginals.map(pay);let marginVariance=0;for(let j=0;j<3;j++)for(let k=0;k<3;k++)marginVariance+=gradient[j]*(options.marginHead??CBB_CONDITIONAL_OUTCOME_HEAD).covariance[j][k]*gradient[k];if(marginVariance< -1e-14)throw Error('negative_parameter_variance');return{mean,variance:variance+marginVariance,standardError:Math.sqrt(variance+marginVariance),headVariance:variance,marginVariance,gradient,components:values,meaning:'Working payoff sensitivity across fitted head and calibration cubature, not game-outcome variance or a posterior coverage claim'};}
 function summary(){const s=base.summary();let dt=0,dhh=0,daa=0,dha=0;for(let i=0;i<n;i++){const{home:h,away:a}=cells[i],d=delta[i];dt+=d*(h+a);dhh+=d*h*h;daa+=d*a*a;dha+=d*h*a;}const totalMean=s.totalMean+dt,homeMean=(totalMean+s.marginMean)/2,awayMean=(totalMean-s.marginMean)/2,homeVariance=s.homeVariance+s.homeMean**2+dhh-homeMean**2,awayVariance=s.awayVariance+s.awayMean**2+daa-awayMean**2,homeAwayCovariance=s.homeAwayCovariance+s.homeMean*s.awayMean+dha-homeMean*awayMean,totalSd=Math.sqrt(homeVariance+awayVariance+2*homeAwayCovariance);return{...s,totalMean,homeMean,awayMean,homeVariance,awayVariance,homeAwayCovariance,totalSd,marginTotalCorrelation:(homeVariance-awayVariance)/(s.marginSd*totalSd),quadratureErrorEstimate:s.quadratureErrorEstimate+extra,numericalMeanErrorEstimate:s.numericalMeanErrorEstimate+Math.max(grid.bounds.homeMax,grid.bounds.awayMax)*extra,numericalSecondMomentErrorEstimate:s.numericalSecondMomentErrorEstimate+Math.max(grid.bounds.homeMax,grid.bounds.awayMax)**2*extra};}
 function finiteTotalMarginal(){const map=new Map<number,number>();cells.forEach((c,i)=>{const t=c.home+c.away;map.set(t,(map.get(t)??0)+weights[i]);});const values=[...map.keys()].sort((a,b)=>a-b),probabilities=values.map(v=>map.get(v)!);return{values,probabilities,capturedMass:probabilities.reduce((s,p)=>s+p,0)};}
 return{base,original,head,components:cs,familyRelease:CBB_CONDITIONAL_TOTAL_LAW_RELEASE,fitHeadSha256:head.hash,probabilitiesFast,parameterPayoff,summary,finiteTotalMarginal,pmf:()=>({...grid,cells:cells.map((c,i)=>({...c,probability:weights[i]})),quadratureErrorEstimate:grid.quadratureErrorEstimate+extra}),numerical:{sourceError,additionalErrorEstimate:extra,maxGroupMassError,groupReceipts},baseLatent:latent};
}
