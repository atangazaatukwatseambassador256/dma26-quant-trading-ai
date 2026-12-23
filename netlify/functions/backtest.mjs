import { json, readBody, requireMethod, clampNumber } from "./_shared.mjs";
export async function handler(event) {
  const methodError = requireMethod(event); if (methodError) return methodError;
  const body = readBody(event); if (!body) return json(400, { error: "Invalid JSON body." });
  const bars = body.bars;
  if (!Array.isArray(bars) || bars.length < 60 || bars.length > 20000) return json(400, { error: "Supply 60 to 20,000 historical OHLC candles." });
  const fast = Math.round(clampNumber(body.fastPeriod, 2, 100, 10));
  const slow = Math.round(clampNumber(body.slowPeriod, fast + 1, 300, 30));
  if (slow <= fast) return json(400, { error: "Slow moving-average period must be greater than fast period." });
  if (bars.length <= slow + 2) return json(400, { error: "Provide more candles than the slow period (at least slow period plus 3)." });
  const feeBps = clampNumber(body.feeBps, 0, 200, 2);
  const slippageBps = clampNumber(body.slippageBps, 0, 200, 1);
  const closes = bars.map(b => Number(b.close));
  if (closes.some(x => !Number.isFinite(x) || x <= 0)) return json(400, { error: "Every candle must contain a positive numeric close." });
  const sma = (end, period) => { let sum=0; for(let j=end-period+1;j<=end;j++) sum+=closes[j]; return sum/period; };
  let position=0, equity=1, peak=1, maxDrawdown=0, trades=0, wins=0, grossWin=0, grossLoss=0;
  const returns=[];
  for(let i=slow;i<closes.length-1;i++) {
    const fastNow=sma(i,fast), slowNow=sma(i,slow), fastPrev=sma(i-1,fast), slowPrev=sma(i-1,slow);
    const signal = fastNow>slowNow ? 1 : -1;
    const priorSignal = fastPrev>slowPrev ? 1 : -1;
    const nextPosition = signal;
    const turnover = Math.abs(nextPosition-position);
    const cost = turnover*(feeBps+slippageBps)/10000;
    const marketReturn = (closes[i+1]-closes[i])/closes[i];
    const strategyReturn = position*marketReturn-cost;
    equity *= (1+strategyReturn);
    returns.push(strategyReturn);
    if(turnover){trades++; if(strategyReturn>0){wins++;grossWin+=strategyReturn;} else if(strategyReturn<0)grossLoss+=Math.abs(strategyReturn);}
    position=nextPosition;
    peak=Math.max(peak,equity); maxDrawdown=Math.max(maxDrawdown,(peak-equity)/peak);
    void priorSignal;
  }
  const avg=returns.reduce((a,b)=>a+b,0)/(returns.length||1);
  const variance=returns.reduce((a,b)=>a+(b-avg)**2,0)/(returns.length||1);
  const sharpe=variance>0 ? avg/Math.sqrt(variance)*Math.sqrt(252) : null;
  return json(200,{strategy:"Long/short moving-average regime (fast vs slow)",bars:bars.length,periods:{fast,slow},assumptions:{feeBps,slippageBps,positionSizing:"100% notional, no leverage",execution:"Signal from candle close; return begins on next candle"},metrics:{totalReturnPct:Number(((equity-1)*100).toFixed(2)),maxDrawdownPct:Number((maxDrawdown*100).toFixed(2)),tradeChanges:trades,winRatePct:trades?Number((wins/trades*100).toFixed(2)):null,profitFactor:grossLoss?Number((grossWin/grossLoss).toFixed(2)):null,annualizedSharpeApprox:sharpe===null?null:Number(sharpe.toFixed(2))},warning:"Demonstration backtest only. Results depend on data quality and assumptions; no out-of-sample split, survivorship-bias correction, corporate actions or broker-specific execution model is applied. Not a prediction of future performance."});
}
