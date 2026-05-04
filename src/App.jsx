import { useEffect, useMemo, useState } from 'react';

const SAVE_KEY = 'danta-king-save-v2';
const BASE_PRINCIPAL = 1_000_000;
const STARTING_CASH = 1_000_000;
const MIN_INVESTMENT = 10_000;
const COVER_IMAGE_SRC = '/game-cover.png';

const STAGES = [
  { name: '무관심 종목', returnRate: 0 },
  { name: '거래량 증가', returnRate: 5 },
  { name: '종토방 입소문', returnRate: 12 },
  { name: '테마 편입', returnRate: 25 },
  { name: '뉴스 발생', returnRate: 40 },
  { name: 'VI 발동', returnRate: 65 },
  { name: '상한가', returnRate: 100 },
  { name: '2연상', returnRate: 180 },
  { name: '투자주의', returnRate: 300 },
  { name: '세력의 영역', returnRate: 600 },
  { name: '텐버거', returnRate: 1000 },
];

const HOLD_RATES = [80, 75, 70, 62, 55, 48, 42, 35, 28, 20];

const STOCK_NAMES = [
  '가상AI로보틱스',
  '픽션그린에너지',
  '상상바이오랩스',
  '모의전력기술',
  '허구초전도소재',
  '드림우주항공',
  '가온원전테크',
  '서울가상양자',
  '픽셀반도체소재',
  '에코모의수소',
  '네오상상배터리',
  '퓨처클릭로봇',
  '단타월드소재',
  '무한상상테크',
];

const EVENTS = [
  {
    id: 'foreign-buy',
    group: 'positive',
    title: '외국인 순매수',
    description: '외국인이 갑자기 매수하기 시작했습니다.',
    rateDelta: 15,
  },
  {
    id: 'policy',
    group: 'positive',
    title: '정부 정책 수혜',
    description: '정부가 관련 산업 육성 정책을 발표했습니다.',
    rateDelta: 20,
  },
  {
    id: 'global-rumor',
    group: 'positive',
    title: '글로벌 기업 협업설',
    description: '해외 대기업과 협업설이 돌고 있습니다.',
    rateDelta: 25,
    failStageDelta: -2,
  },
  {
    id: 'board-madness',
    group: 'positive',
    title: '종토방 광기',
    description: "종토방에 '내일 점상'이라는 글이 도배됩니다.",
    rateDelta: 10,
    riskNextTurn: true,
  },
  {
    id: 'creator-mention',
    group: 'positive',
    title: '유튜버 언급',
    description: '유명 주식 유튜버가 이 종목을 언급했습니다.',
    rateDelta: 12,
    volatility: true,
  },
  {
    id: 'averaging-temptation',
    group: 'positive',
    title: '물타기 유혹',
    description: '평단을 낮출 기회라는 말이 돌기 시작했습니다.',
    actionRateDelta: { buy: 15, hold: -5 },
  },
  {
    id: 'premarket-red',
    group: 'positive',
    title: '장전 호가 빨간불',
    description: '장 시작 전부터 매수 호가가 강하게 붙었습니다.',
    actionRateDelta: { buy: 10 },
    actionSuccessStageDelta: { buy: 3 },
  },
  {
    id: 'bid-wall',
    group: 'positive',
    title: '매수잔량 벽',
    description: '아래 호가에 두꺼운 매수잔량이 쌓였습니다.',
    rateDelta: 10,
    mentalDamage: 15,
  },
  {
    id: 'streamer-ride',
    group: 'positive',
    title: '단타왕 방송 탑승',
    description: '단타 고수 방송에서 이 종목을 실시간으로 보고 있습니다.',
    actionRateDelta: { buy: 20, hold: -5 },
    failStageDelta: -3,
    mentalDamage: 15,
  },
  {
    id: 'priced-in',
    group: 'negative',
    title: '호재 선반영',
    description: '대형 호재가 나왔지만 이미 주가에 반영되었다고 합니다.',
    rateDelta: -20,
  },
  {
    id: 'institution-sell',
    group: 'negative',
    title: '기관 매도',
    description: '기관이 대량 매도를 시작했습니다.',
    rateDelta: -15,
  },
  {
    id: 'rights-rumor',
    group: 'negative',
    title: '유상증자 루머',
    description: '장 마감 후 유상증자 루머가 돌기 시작했습니다.',
    rateDelta: -25,
    failStageDelta: -3,
    mentalDamage: 20,
  },
  {
    id: 'cb-release',
    group: 'negative',
    title: 'CB 물량 출회',
    description: '전환사채 물량이 시장에 풀렸습니다.',
    rateDelta: -20,
    failStageDelta: -2,
    mentalDamage: 20,
  },
  {
    id: 'owner-sell',
    group: 'negative',
    title: '대주주 매도',
    description: '대주주가 지분 일부를 매도했습니다.',
    rateDelta: -30,
    instantGameOverChanceOnFail: 20,
    mentalDamage: 30,
  },
  {
    id: 'exchange-query',
    group: 'negative',
    title: '조회공시 요구',
    description: '거래소가 현저한 시황변동에 대한 조회공시를 요구했습니다.',
    rateDelta: -10,
    failStageDelta: -2,
  },
  {
    id: 'no-known-reason',
    group: 'negative',
    title: '회사 답변: 아는 바 없음',
    description: '회사는 급등 사유에 대해 아는 바 없다고 밝혔습니다.',
    rateDelta: -25,
  },
  {
    id: 'shakeout',
    group: 'positive',
    title: '개미털기',
    description: '순간적으로 흔들었지만 물량을 털어내는 움직임처럼 보입니다.',
    actionRateDelta: { buy: -5, hold: 10 },
    actionSuccessStageDelta: { hold: 2 },
  },
  {
    id: 'breather',
    group: 'positive',
    title: '숨 고르기',
    description: '급등 뒤 잠시 쉬어가는 구간이라는 의견이 많습니다.',
    actionRateDelta: { buy: -10, hold: 20 },
  },
  {
    id: 'single-price-warning',
    group: 'special',
    title: '단일가 매매 예고',
    description: '과열 구간 진입으로 단일가 매매 전환 가능성이 거론됩니다.',
    actionRateDelta: { hold: 5 },
    mentalDamage: 20,
  },
  {
    id: 'board-fight',
    group: 'special',
    title: '찬티 vs 안티 대전',
    description: '게시판에서 찬티와 안티가 동시에 폭주합니다.',
    rateDeltaOptions: [-10, 10],
    volatility: true,
  },
  {
    id: 'lockup-release',
    group: 'negative',
    title: '보호예수 해제',
    description: '묶여 있던 물량이 시장에 나올 수 있다는 이야기가 돕니다.',
    rateDelta: -25,
    failStageDelta: -3,
    mentalDamage: 15,
  },
  {
    id: 'audit-season',
    group: 'negative',
    title: '감사보고서 시즌',
    description: '감사보고서 제출 시기가 다가오며 불안감이 커집니다.',
    rateDelta: -20,
    mentalDamage: 30,
  },
  {
    id: 'after-hours-crash',
    group: 'negative',
    title: '시간외 급락',
    description: '시간외 거래에서 갑자기 매도 물량이 쏟아졌습니다.',
    rateDelta: -10,
    nextTurnStageDelta: -1,
  },
  {
    id: 'closing-bomb',
    group: 'negative',
    title: '종가 폭탄',
    description: '장 막판에 큰 매도 물량이 한 번에 나왔습니다.',
    rateDelta: -15,
    failStageDelta: -2,
    mentalDamage: 20,
  },
  {
    id: 'disclosure-wait',
    group: 'special',
    title: '장마감 공시 대기',
    description: '장 마감 뒤 무언가 공시가 나올 것 같다는 분위기입니다.',
    successStageDelta: 2,
    failStageDelta: -3,
    volatility: true,
  },
  {
    id: 'vi',
    group: 'special',
    title: 'VI 발동',
    description: '변동성 완화장치가 발동되었습니다.',
    successStageDelta: 2,
    failStageDelta: -2,
  },
  {
    id: 'halt',
    group: 'special',
    title: '거래정지',
    description: "거래가 정지되었습니다. 익절 외 선택은 '거래정지 엔딩'으로 이어집니다.",
    haltOnRiskAction: true,
    rateDelta: -5,
  },
  {
    id: 'operation-over',
    group: 'special',
    title: '작전 종료',
    description: '세력이 빠져나갔습니다.',
    resetStage: true,
    mentalDamage: 25,
  },
  {
    id: 'spin-off',
    group: 'special',
    title: '물적분할',
    description: '알짜 사업부가 자회사로 분리됩니다.',
    directStageDelta: -3,
    mentalDamage: 40,
  },
  {
    id: 'delisting-review',
    group: 'special',
    title: '상폐 심사',
    description: '상장폐지 실질심사 대상이 되었습니다.',
    instantGameOver: true,
  },
  {
    id: 'closing-auction-miracle',
    group: 'special',
    title: '동시호가 기적',
    description: '동시호가에 이상한 매수세가 들어오며 분위기가 뒤집힐 수 있습니다.',
    rateDelta: -5,
    rescueChanceOnFail: 20,
  },
  {
    id: 'upper-limit-locked',
    group: 'positive',
    title: '상한가 문 닫힘',
    description: '상한가 잔량이 쌓였지만 다음 턴에는 부담이 커집니다.',
    successStageDelta: 2,
    nextTurnRateDelta: -15,
  },
  {
    id: 'orderbook-freeze',
    group: 'special',
    title: '호가창 먹통',
    description: '호가창이 멈춘 것처럼 보이며 익절 주문이 들어가지 않습니다.',
    blockSell: true,
    rateDelta: -10,
  },
  {
    id: 'alert-spam',
    group: 'special',
    title: '키움 알림 폭주',
    description: '체결 알림과 커뮤니티 알림이 동시에 쏟아집니다.',
    rateDelta: 10,
    mentalDamage: 10,
  },
  {
    id: 'screenshot-spread',
    group: 'positive',
    title: '캡처 인증 확산',
    description: '수익 인증 캡처가 퍼지며 관심이 급격히 몰립니다.',
    rateDelta: 15,
    riskNextTurn: true,
  },
];

const ACTIONS = {
  buy: {
    label: '추매',
    description: '보유 판매수익으로 추가 매수 후 판정합니다.',
    tone: 'danger',
  },
  hold: {
    label: '존버',
    description: '성공 시 단계 +1, 실패 시 단계 -1',
    tone: 'neutral',
  },
  sell: {
    label: '익절',
    description: '현재 평가금액을 판매수익으로 저장하고 다음 종목으로 이어갑니다.',
    tone: 'safe',
  },
};

const ENDING_LABELS = {
  'take-profit': '익절 정산',
  tenbagger: '텐버거 정산',
  collapse: '게임오버',
  mental: '멘탈 붕괴 엔딩',
  halt: '거래정지 엔딩',
  delisting: '상폐 심사 엔딩',
};

const moneyFormatter = new Intl.NumberFormat('ko-KR');

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function randomStockName() {
  return pickRandom(STOCK_NAMES);
}

function formatWon(amount) {
  return `${moneyFormatter.format(Math.round(Math.abs(amount)))}원`;
}

function formatSignedWon(amount) {
  if (amount > 0) return `+${formatWon(amount)}`;
  if (amount < 0) return `-${formatWon(amount)}`;
  return formatWon(0);
}

function formatReturnRate(returnRate) {
  if (returnRate > 0) return `+${returnRate}%`;
  return `${returnRate}%`;
}

function formatValuationWithRate(amount, returnRate) {
  return `${formatWon(amount)} (${formatReturnRate(returnRate)})`;
}

function getStageMoney(stage, principal = BASE_PRINCIPAL) {
  const safeStage = clamp(stage, 0, STAGES.length - 1);
  const returnRate = STAGES[safeStage].returnRate;
  const profitAmount = Math.round((principal * returnRate) / 100);
  const saleRevenue = principal + profitAmount;

  return {
    returnRate,
    profitAmount,
    saleRevenue,
    valuationAmount: saleRevenue,
  };
}

function getMoneyByReturn(returnRate, settled, principal = BASE_PRINCIPAL) {
  const profitAmount = Math.round((principal * returnRate) / 100);
  const valuationAmount = Math.max(0, principal + profitAmount);

  return {
    profitAmount,
    valuationAmount,
    saleRevenue: settled ? valuationAmount : 0,
  };
}

function createEmptySaveData() {
  return {
    cashBalance: 0,
    highScore: 0,
    bestSaleRevenue: 0,
    settledTrades: 0,
    lastSavedAt: null,
  };
}

function normalizeSaveData(value) {
  const empty = createEmptySaveData();
  if (!value || typeof value !== 'object') return empty;
  const bestSaleRevenue = Number.isFinite(value.bestSaleRevenue)
    ? value.bestSaleRevenue
    : empty.bestSaleRevenue;
  const legacyCashBalance = Number.isFinite(value.cashBalance)
    ? value.cashBalance
    : Number.isFinite(value.totalSalesRevenue)
      ? value.totalSalesRevenue
      : empty.cashBalance;

  return {
    cashBalance: legacyCashBalance,
    highScore: Number.isFinite(value.highScore)
      ? value.highScore
      : Math.max(legacyCashBalance, bestSaleRevenue),
    bestSaleRevenue,
    settledTrades: Number.isFinite(value.settledTrades)
      ? value.settledTrades
      : empty.settledTrades,
    lastSavedAt: typeof value.lastSavedAt === 'string' ? value.lastSavedAt : empty.lastSavedAt,
  };
}

function loadSaveData() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return normalizeSaveData(raw ? JSON.parse(raw) : null);
  } catch {
    return createEmptySaveData();
  }
}

function persistSaveData(data) {
  localStorage.setItem(SAVE_KEY, JSON.stringify(data));
}

function clampInvestment(amount, cashBalance) {
  const max = Math.max(0, Math.floor(cashBalance));
  if (max <= 0) return 0;
  const min = Math.min(MIN_INVESTMENT, max);
  return clamp(Math.round(Number(amount) || min), min, max);
}

function getBaseRate(stage, action) {
  const base = HOLD_RATES[clamp(stage, 0, HOLD_RATES.length - 1)];
  return action === 'buy' ? base - 10 : base;
}

function getEventRateDelta(event, action) {
  return (event.rateDelta ?? 0) + (event.actionRateDelta?.[action] ?? 0);
}

function getActionRate(stage, action, event, turnRateDelta = 0) {
  if (action === 'sell') return 100;
  return clamp(getBaseRate(stage, action) + getEventRateDelta(event, action) + turnRateDelta, 5, 95);
}

function getStageDeltaForAction(event, action, isSuccess) {
  if (isSuccess) {
    return event.actionSuccessStageDelta?.[action] ?? event.successStageDelta ?? (action === 'buy' ? 2 : 1);
  }

  return event.actionFailStageDelta?.[action] ?? event.failStageDelta ?? (action === 'buy' ? -2 : -1);
}

function formatPercentDelta(value) {
  if (value > 0) return `+${value}%`;
  if (value < 0) return `${value}%`;
  return '0%';
}

function getRateEffectLabel(event) {
  const buyDelta = getEventRateDelta(event, 'buy');
  const holdDelta = getEventRateDelta(event, 'hold');
  const labels = [];

  if (buyDelta !== holdDelta) {
    labels.push(`추매 ${formatPercentDelta(buyDelta)} / 존버 ${formatPercentDelta(holdDelta)}`);
  } else if (buyDelta !== 0) {
    labels.push(`성공률 ${formatPercentDelta(buyDelta)}`);
  }

  if (event.blockSell) labels.push('익절 불가');
  if (event.rescueChanceOnFail) labels.push(`실패 시 ${event.rescueChanceOnFail}% 생존`);
  if (event.nextTurnStageDelta) labels.push(`다음 턴 ${event.nextTurnStageDelta > 0 ? '+' : ''}${event.nextTurnStageDelta}단계`);
  if (event.nextTurnRateDelta) labels.push(`다음 턴 성공률 ${formatPercentDelta(event.nextTurnRateDelta)}`);

  return labels.length ? labels.join(' / ') : '변칙 판정';
}

function getResultByReturn(returnRate) {
  if (returnRate < 0) {
    return {
      title: '강제 장투자',
      comment: '익절 버튼은 있었지만 누르지 않았습니다.',
    };
  }

  if (returnRate < 50) {
    return {
      title: '소심한 개미',
      comment: '살아남은 것도 실력입니다.',
    };
  }

  if (returnRate < 100) {
    return {
      title: '단타 성공자',
      comment: '국장에서 이 정도면 꽤 잘 도망쳤습니다.',
    };
  }

  if (returnRate < 300) {
    return {
      title: '상한가 헌터',
      comment: '욕심과 판단 사이에서 살아남았습니다.',
    };
  }

  if (returnRate < 600) {
    return {
      title: '종토방 전설',
      comment: '찬티와 안티 사이에서 길을 찾았습니다.',
    };
  }

  if (returnRate < 1000) {
    return {
      title: '세력의 친구',
      comment: '이쯤 되면 운도 실력처럼 보입니다.',
    };
  }

  return {
    title: '텐버거의 신',
    comment: '축하합니다. 다시 하라고 하면 못 할 수도 있습니다.',
  };
}

const EARLY_PROTECTED_EVENT_IDS = new Set([
  'halt',
  'operation-over',
  'spin-off',
  'delisting-review',
  'owner-sell',
]);

function resolveEventModifiers(event) {
  if (!event.rateDeltaOptions) return event;
  return {
    ...event,
    rateDelta: pickRandom(event.rateDeltaOptions),
  };
}

function getEvent({ riskTurns, stage, turn = 1 }) {
  const candidates =
    turn <= 3
      ? EVENTS.filter((event) => !EARLY_PROTECTED_EVENT_IDS.has(event.id))
      : EVENTS;
  const positive = candidates.filter((event) => event.group === 'positive');
  const negative = candidates.filter((event) => event.group === 'negative');
  const special = candidates.filter((event) => event.group === 'special');
  const pool = [...positive, ...positive, ...negative, ...negative, ...special];

  if (riskTurns > 0 || stage >= 6) {
    pool.push(...negative, ...negative, ...special);
  }

  if (stage >= 8) {
    pool.push(...special, ...negative);
  }

  return resolveEventModifiers(pickRandom(pool.length ? pool : positive));
}

function makeInitialGame(investmentAmount = BASE_PRINCIPAL, isSeedMoney = true) {
  const stockName = randomStockName();

  return {
    stockName,
    investmentAmount,
    isSeedMoney,
    stage: 0,
    peakStage: 0,
    turn: 1,
    mental: 100,
    riskTurns: 0,
    turnRateDelta: 0,
    event: getEvent({ riskTurns: 0, stage: 0, turn: 1 }),
    lastMessage: `${stockName}에 ${formatWon(investmentAmount)}을 투입했습니다.`,
    effect: 'idle',
    effectKey: 0,
  };
}

function getVirtualMarketStats(stage, turn, effect) {
  const stageBoost = stage * 17;
  const turnBoost = (turn % 7) * 9;
  const effectBoost = effect === 'success' ? 32 : effect === 'fail' ? -18 : 0;
  const volumePower = clamp(42 + stageBoost + turnBoost + effectBoost, 18, 240);
  const tradeHeat = clamp(34 + stage * 8 + (effect === 'success' ? 22 : 0), 12, 99);
  const bidAskShake = clamp(12 + stage * 6 + (effect === 'fail' ? 36 : 0), 8, 92);

  return {
    volumePower,
    tradeHeat,
    bidAskShake,
    label: effect === 'fail' ? '매도 압박' : stage >= 6 ? '체결 폭주' : stage >= 3 ? '관심 급증' : '관망 구간',
  };
}

function StockVisual({ stage, effect }) {
  const height = 34 + stage * 5;
  const isDanger = effect === 'fail';
  const isSuccess = effect === 'success';
  const accent = isDanger ? '#fb7185' : '#34d399';
  const volumeBars = [22, 34, 28, 46, 32, 54, 38, 68, 45, 82, 58, 92];
  const trend = isSuccess ? 'rise' : isDanger ? 'crash' : 'idle';
  const idleDotY = 36 + (10 - stage) * 4;
  const dotY = isSuccess ? Math.max(18, 52 - stage * 3) : isDanger ? 154 : idleDotY;
  const linePath = isSuccess
    ? `M40 132 C84 130 106 112 138 116 C176 121 197 92 228 86 C266 78 290 55 322 48 C350 40 366 28 382 ${dotY}`
    : isDanger
      ? `M40 ${Math.max(38, 78 - stage * 4)} C86 42 112 54 144 50 C178 48 205 74 232 86 C268 100 296 122 326 134 C350 146 370 150 382 ${dotY}`
      : `M40 122 C90 ${120 - height}, 146 ${138 - height}, 198 ${104 - height} S304 ${98 - height}, 382 ${dotY}`;

  return (
    <svg
      className={`animated-stock-chart chart-${trend} h-36 w-full max-w-sm drop-shadow-2xl sm:h-44`}
      viewBox="0 0 420 190"
      role="img"
      aria-label="가상 종목 움직임 장식"
    >
      <defs>
        <linearGradient id="chartGlow" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="0.95" />
          <stop offset="100%" stopColor="#facc15" stopOpacity="0.72" />
        </linearGradient>
      </defs>
      <rect width="420" height="190" rx="18" fill="rgba(15,23,42,0.58)" />
      <rect className="chart-scan-line" x="-80" y="0" width="70" height="190" fill="rgba(125,211,252,0.08)" />
      {[40, 70, 100, 130].map((y) => (
        <path key={y} d={`M22 ${y}H398`} stroke="rgba(148,163,184,0.14)" />
      ))}
      {[58, 112, 166, 220, 274, 328, 382].map((x, index) => {
        const baseHeight = 24 + ((index + stage) % 4) * 10;
        const candleHeight = baseHeight + (isSuccess ? index * 3 : isDanger && index > 3 ? 18 : 0);
        const trendOffset = isSuccess ? -index * 6 : isDanger ? index * 9 - 26 : 0;
        const baseY = 110 - candleHeight + (index % 2) * 8;
        const y = clamp(baseY + trendOffset, 16, 138 - candleHeight);
        const fill = isDanger && index > 2 ? '#fb7185' : index % 3 === 0 ? '#facc15' : accent;

        return (
          <g key={x} className="candle-stack" style={{ '--delay': `${index * 90}ms` }}>
            <path
              className="candle-wick"
              d={`M${x} ${y - 12}V${y + candleHeight + 12}`}
              stroke={fill}
              strokeWidth="3"
              strokeLinecap="round"
              opacity="0.8"
            />
            <rect
              className="candle-body"
              x={x - 10}
              y={y}
              width="20"
              height={candleHeight}
              rx="5"
              fill={fill}
              opacity="0.92"
            />
          </g>
        );
      })}
      <path
        className="trend-fill"
        d={`${linePath} L382 142 L40 142 Z`}
        fill={isDanger ? 'rgba(251,113,133,0.14)' : 'rgba(52,211,153,0.12)'}
      />
      <path
        className="animated-chart-line"
        d={linePath}
        fill="none"
        stroke="url(#chartGlow)"
        strokeWidth="8"
        strokeLinecap="round"
      />
      {isSuccess && (
        <path
          className="trend-arrow trend-arrow-up"
          d="M326 56 L382 22 M382 22 L374 62 M382 22 L342 24"
          fill="none"
          stroke="#facc15"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {isDanger && (
        <path
          className="trend-arrow trend-arrow-down"
          d="M324 112 L382 154 M382 154 L372 116 M382 154 L340 152"
          fill="none"
          stroke="#fb7185"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      <circle className="price-ring" cx="382" cy={dotY} r="16" fill="none" stroke="#facc15" strokeOpacity="0.28" strokeWidth="4" />
      <circle className="price-dot" cx="382" cy={dotY} r="9" fill="#facc15" />
      <g transform="translate(24 150)">
        {volumeBars.map((bar, index) => {
          const barHeight = Math.max(14, Math.min(38, bar * (0.45 + stage * 0.055)));
          const fill = isDanger && index > 6 ? '#fb7185' : index % 3 === 0 ? '#facc15' : accent;

          return (
            <rect
              key={index}
              className="volume-bar"
              x={index * 31}
              y={38 - barHeight}
              width="18"
              height={barHeight}
              rx="4"
              fill={fill}
              opacity="0.78"
              style={{ '--delay': `${index * 70}ms` }}
            />
          );
        })}
      </g>
    </svg>
  );
}

function MarketPulsePanel({ stage, turn, effect }) {
  const stats = getVirtualMarketStats(stage, turn, effect);
  const bars = [0.52, 0.74, 0.46, 0.92, 0.63, 0.84, 0.58, 1];

  return (
    <div className="w-full max-w-sm rounded-lg border border-slate-700/70 bg-slate-950/64 p-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-black uppercase tracking-[0.18em] text-slate-500">
          가상 체결
        </span>
        <span
          className={`rounded-full px-2 py-1 text-xs font-black ${
            effect === 'fail' ? 'bg-rose-300 text-rose-950' : 'bg-teal-300 text-teal-950'
          }`}
        >
          {stats.label}
        </span>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div>
          <div className="text-[11px] font-bold text-slate-500">거래량</div>
          <div className="mt-1 text-sm font-black text-amber-100">{stats.volumePower}%</div>
        </div>
        <div>
          <div className="text-[11px] font-bold text-slate-500">체결강도</div>
          <div className="mt-1 text-sm font-black text-teal-100">{stats.tradeHeat}</div>
        </div>
        <div>
          <div className="text-[11px] font-bold text-slate-500">호가흔들림</div>
          <div className="mt-1 text-sm font-black text-rose-100">{stats.bidAskShake}</div>
        </div>
      </div>
      <div className="mt-3 flex h-8 items-end gap-1 overflow-hidden rounded-md bg-slate-900/76 px-2 py-1">
        {bars.map((ratio, index) => (
          <span
            key={index}
            className={`market-equalizer-bar flex-1 rounded-sm ${
              effect === 'fail' ? 'bg-rose-300' : index % 3 === 0 ? 'bg-amber-200' : 'bg-teal-300'
            }`}
            style={{
              height: `${Math.max(18, ratio * stats.tradeHeat)}%`,
              '--delay': `${index * 85}ms`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

function SalesRecordPanel({ saveData }) {
  return (
    <div className="rounded-lg border border-slate-700/80 bg-slate-950/72 p-4 text-left">
      <div className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-200">
        세이브 기록
      </div>
      <div className="mt-3 grid gap-2 text-sm text-slate-200">
        <div className="flex justify-between gap-4">
          <span className="text-slate-400">보유 판매수익</span>
          <strong className="text-lg text-amber-200">
            {formatWon(saveData.cashBalance)}
          </strong>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-400">최고 기록</span>
          <span>{formatWon(saveData.highScore)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-400">최고 단일 판매</span>
          <span>{formatWon(saveData.bestSaleRevenue)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-400">정산 횟수</span>
          <span>{saveData.settledTrades}회</span>
        </div>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        최고 기록은 한 번이라도 도달한 가장 높은 보유 판매수익입니다.
      </p>
    </div>
  );
}

function Disclaimer() {
  return (
    <p className="rounded-md border border-slate-700/80 bg-slate-950/70 px-4 py-3 text-center text-xs leading-relaxed text-slate-300 sm:text-sm">
      이 게임은 국장 밈을 활용한 풍자용 가상 게임입니다. 실제 투자 추천이 아니며,
      실제 종목명, 실제 주가, 실제 뉴스는 사용하지 않습니다. 판매수익은 게임 내
      가상 금액입니다.
    </p>
  );
}

function StatCard({ label, value, accent }) {
  return (
    <div className="rounded-lg border border-slate-700/75 bg-slate-900/70 p-3">
      <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
        {label}
      </div>
      <div className={`mt-1 break-keep text-base font-black sm:text-lg ${accent ?? 'text-slate-100'}`}>
        {value}
      </div>
    </div>
  );
}

function GameCover({ children, onReveal }) {
  const [hasImage, setHasImage] = useState(true);
  const revealProps = {
    role: 'button',
    tabIndex: 0,
    onClick: onReveal,
    onKeyDown: (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onReveal();
      }
    },
  };

  if (!hasImage) {
    return (
      <div
        {...revealProps}
        className="relative cursor-pointer overflow-hidden rounded-lg border border-slate-700/80 bg-slate-900/72 p-4 outline-none transition focus:ring-2 focus:ring-teal-200"
      >
        <div className="flex min-h-[320px] flex-col items-center justify-center sm:min-h-[430px]">
          <StockVisual stage={6} effect="success" />
          <div className="mt-4 grid w-full max-w-md grid-cols-3 gap-2 text-center">
            {['추매', '존버', '익절'].map((label) => (
              <div
                key={label}
                className="rounded-md border border-slate-700 bg-slate-950/68 px-2 py-3 text-sm font-black text-slate-200"
              >
                {label}
              </div>
            ))}
          </div>
        </div>
        {children}
      </div>
    );
  }

  return (
    <div
      {...revealProps}
      className="relative cursor-pointer overflow-hidden rounded-lg border border-slate-700/80 bg-slate-950 shadow-2xl outline-none transition focus:ring-2 focus:ring-teal-200"
    >
      <img
        src={COVER_IMAGE_SRC}
        alt="내꿈은 단타왕 게임 표지"
        className="min-h-[320px] w-full bg-slate-950 object-cover sm:min-h-[430px]"
        onError={() => setHasImage(false)}
      />
      {children}
    </div>
  );
}

function CoverStartPopup({ saveData, onStart, onShowSales }) {
  return (
    <div className="absolute inset-0 flex items-end justify-center bg-gradient-to-t from-black via-black/24 to-transparent p-4 sm:p-6">
      <div
        className="w-full max-w-md rounded-lg border border-amber-200/45 bg-slate-950/82 p-4 text-center shadow-2xl backdrop-blur-md sm:p-5"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="rounded-md border border-amber-300/35 bg-amber-300/10 px-3 py-2">
          <div className="text-xs font-bold text-amber-100">보유 판매수익</div>
          <div className="mt-1 text-2xl font-black text-amber-200">
            {formatWon(saveData.cashBalance)}
          </div>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto]">
          <button
            type="button"
            onClick={onStart}
            className="rounded-lg bg-teal-300 px-5 py-4 text-lg font-black text-slate-950 transition hover:bg-teal-200 focus:outline-none focus:ring-2 focus:ring-teal-100"
          >
            게임 시작하기
          </button>
          <button
            type="button"
            onClick={onShowSales}
            className="rounded-lg border border-slate-600 bg-slate-950/82 px-4 py-4 text-sm font-black text-slate-100 transition hover:border-amber-200 hover:text-amber-100 focus:outline-none focus:ring-2 focus:ring-amber-100"
          >
            세이브
          </button>
        </div>
      </div>
    </div>
  );
}

function StartScreen({ onStart, saveData }) {
  const [showSales, setShowSales] = useState(false);
  const [showStartPopup, setShowStartPopup] = useState(false);

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-8">
      <section className="market-grid w-full max-w-6xl overflow-hidden rounded-lg border border-slate-700/80 bg-slate-950/82 shadow-2xl">
        <div className="p-3 sm:p-5">
          <GameCover onReveal={() => setShowStartPopup(true)}>
            {showStartPopup && (
              <CoverStartPopup
                saveData={saveData}
                onStart={onStart}
                onShowSales={() => setShowSales((value) => !value)}
              />
            )}
          </GameCover>
        </div>
        <div className="px-3 pb-4 sm:px-5 sm:pb-5">
          <Disclaimer />
          {showSales && (
            <div className="mt-4">
              <SalesRecordPanel saveData={saveData} />
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

function InvestmentScreen({ saveData, onInvest, onHome }) {
  const maxInvestment = Math.max(0, Math.floor(saveData.cashBalance));
  const defaultInvestment = clampInvestment(Math.min(STARTING_CASH / 2, maxInvestment), maxInvestment);
  const [investment, setInvestment] = useState(defaultInvestment);
  const stageZeroMoney = getStageMoney(0, investment);
  const presetRates = [0.25, 0.5, 0.75, 1];

  function updateInvestment(value) {
    setInvestment(clampInvestment(value, maxInvestment));
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-8 text-slate-100">
      <section className="market-grid w-full max-w-4xl rounded-lg border border-slate-700/80 bg-slate-950/84 p-5 shadow-2xl sm:p-8">
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="flex flex-col justify-center rounded-lg border border-slate-700/70 bg-slate-900/64 p-4">
            <StockVisual stage={2} effect="success" />
            <div className="mt-4 grid grid-cols-2 gap-3">
              <StatCard label="보유 판매수익" value={formatWon(saveData.cashBalance)} accent="text-amber-200" />
              <StatCard label="최고 기록" value={formatWon(saveData.highScore)} />
            </div>
          </div>

          <div>
            <div className="text-sm font-bold text-teal-200">투입금 선택</div>
            <h1 className="mt-2 text-4xl font-black sm:text-5xl">다음 종목에 얼마 넣을까</h1>
            <p className="mt-3 text-base leading-relaxed text-slate-300">
              보유 판매수익 안에서 투입금을 정합니다. 투입한 금액은 먼저 차감되고,
              익절이나 텐버거 정산 시 평가금액으로 다시 들어옵니다.
            </p>

            <div className="mt-6 rounded-lg border border-slate-700 bg-slate-900/76 p-4">
              <label className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500" htmlFor="investment-input">
                가상 투입금
              </label>
              <input
                id="investment-input"
                type="number"
                min={Math.min(MIN_INVESTMENT, maxInvestment)}
                max={maxInvestment}
                step="10000"
                value={investment}
                onChange={(event) => updateInvestment(event.target.value)}
                className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950 px-4 py-3 text-xl font-black text-amber-100 outline-none transition focus:border-amber-200"
              />
              <input
                type="range"
                min={Math.min(MIN_INVESTMENT, maxInvestment)}
                max={maxInvestment}
                step="10000"
                value={investment}
                onChange={(event) => updateInvestment(event.target.value)}
                className="mt-4 w-full accent-teal-300"
              />

              <div className="mt-4 grid grid-cols-4 gap-2">
                {presetRates.map((rate) => {
                  const amount = clampInvestment(maxInvestment * rate, maxInvestment);
                  return (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => updateInvestment(amount)}
                      className="rounded-md border border-slate-700 bg-slate-950/76 px-2 py-3 text-sm font-black text-slate-200 transition hover:border-teal-200 hover:text-teal-100"
                    >
                      {rate === 1 ? '전액' : `${Math.round(rate * 100)}%`}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <StatCard
                label="시작 평가금액"
                value={formatValuationWithRate(stageZeroMoney.valuationAmount, stageZeroMoney.returnRate)}
                accent="text-amber-200"
              />
              <StatCard label="남는 판매수익" value={formatWon(saveData.cashBalance - investment)} />
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onInvest(investment)}
                className="rounded-lg bg-teal-300 px-5 py-4 text-lg font-black text-slate-950 transition hover:bg-teal-200 focus:outline-none focus:ring-2 focus:ring-teal-100"
              >
                투입하고 시작
              </button>
              <button
                type="button"
                onClick={onHome}
                className="rounded-lg border border-slate-600 bg-slate-900 px-5 py-4 text-lg font-black text-slate-100 transition hover:border-slate-300 hover:text-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300"
              >
                처음 화면
              </button>
            </div>

            <div className="mt-5">
              <Disclaimer />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function SaveDataScreen({ saveData, onContinue, onHome }) {
  const hasSavedCash = saveData.cashBalance > 0;

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-8 text-slate-100">
      <section className="market-grid w-full max-w-4xl rounded-lg border border-slate-700/80 bg-slate-950/84 p-5 shadow-2xl sm:p-8">
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="flex flex-col justify-center rounded-lg border border-slate-700/70 bg-slate-900/64 p-4">
            <StockVisual stage={hasSavedCash ? 6 : 2} effect="success" />
            <div className="mt-4">
              <SalesRecordPanel saveData={saveData} />
            </div>
          </div>

          <div className="flex flex-col justify-center">
            <div className="text-sm font-bold text-teal-200">저장 데이터</div>
            <h1 className="mt-2 text-4xl font-black sm:text-5xl">
              세이브 확인
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-300">
              저장된 판매수익을 확인한 뒤 다음 종목을 시작합니다. 보유 판매수익이 있으면
              투입금 선택 화면으로 이동하고, 없으면 재도전 지원금을 받은 뒤 시작합니다.
            </p>
            {!hasSavedCash && (
              <div className="mt-5 rounded-lg border border-amber-200/45 bg-amber-300/12 px-4 py-3 text-sm font-black text-amber-100">
                재도전 지원금 {formatWon(STARTING_CASH)}이 지급됩니다. 최고 기록은 유지됩니다.
              </div>
            )}

            <div className="mt-6 grid grid-cols-2 gap-3">
              <StatCard label="보유 판매수익" value={formatWon(saveData.cashBalance)} accent="text-amber-200" />
              <StatCard label="최고 기록" value={formatWon(saveData.highScore)} />
              <StatCard label="최고 단일 판매" value={formatWon(saveData.bestSaleRevenue)} />
              <StatCard label="정산 횟수" value={`${saveData.settledTrades}회`} />
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={onContinue}
                className="rounded-lg bg-teal-300 px-5 py-4 text-lg font-black text-slate-950 transition hover:bg-teal-200 focus:outline-none focus:ring-2 focus:ring-teal-100"
              >
                {hasSavedCash ? '투입금 선택으로' : '재도전 지원금 받고 시작'}
              </button>
              <button
                type="button"
                onClick={onHome}
                className="rounded-lg border border-slate-600 bg-slate-900 px-5 py-4 text-lg font-black text-slate-100 transition hover:border-slate-300 hover:text-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300"
              >
                표지로 돌아가기
              </button>
            </div>

            <div className="mt-5">
              <Disclaimer />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function AddBuyPanel({ game, saveData, amount, onAmountChange, onConfirm, onCancel }) {
  const maxAmount = Math.max(0, Math.floor(saveData.cashBalance));
  const afterInvestment = game.investmentAmount + amount;
  const afterStageMoney = getStageMoney(game.stage, afterInvestment);
  const presetRates = [0.25, 0.5, 0.75, 1];

  function updateAmount(value) {
    onAmountChange(clampInvestment(value, maxAmount));
  }

  return (
    <section className="rounded-lg border border-rose-300/50 bg-rose-500/12 p-4 shadow-danger">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-xs font-black uppercase tracking-[0.18em] text-rose-200">
            추매 금액 선택
          </div>
          <h3 className="mt-1 text-2xl font-black text-rose-50">
            보유 판매수익을 추가로 태웁니다
          </h3>
        </div>
        <div className="rounded-md border border-rose-200/30 bg-slate-950/60 px-3 py-2 text-sm font-black text-rose-100">
          사용 가능 {formatWon(maxAmount)}
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_0.9fr]">
        <div>
          <label className="text-xs font-bold uppercase tracking-[0.16em] text-rose-200" htmlFor="add-buy-input">
            추가 매수 금액
          </label>
          <input
            id="add-buy-input"
            type="number"
            min={Math.min(MIN_INVESTMENT, maxAmount)}
            max={maxAmount}
            step="10000"
            value={amount}
            onChange={(event) => updateAmount(event.target.value)}
            className="mt-2 w-full rounded-lg border border-rose-300/50 bg-slate-950 px-4 py-3 text-xl font-black text-rose-50 outline-none transition focus:border-rose-100"
          />
          <input
            type="range"
            min={Math.min(MIN_INVESTMENT, maxAmount)}
            max={maxAmount}
            step="10000"
            value={amount}
            onChange={(event) => updateAmount(event.target.value)}
            className="mt-4 w-full accent-rose-300"
          />
          <div className="mt-3 grid grid-cols-4 gap-2">
            {presetRates.map((rate) => {
              const presetAmount = clampInvestment(maxAmount * rate, maxAmount);
              return (
                <button
                  key={rate}
                  type="button"
                  onClick={() => updateAmount(presetAmount)}
                  className="rounded-md border border-rose-300/30 bg-slate-950/72 px-2 py-2 text-sm font-black text-rose-100 transition hover:border-rose-100"
                >
                  {rate === 1 ? '전액' : `${Math.round(rate * 100)}%`}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <StatCard label="현재 투입금" value={formatWon(game.investmentAmount)} />
          <StatCard label="추매 후 투입금" value={formatWon(afterInvestment)} accent="text-rose-100" />
          <StatCard
            label="추매 후 평가금액"
            value={formatValuationWithRate(afterStageMoney.valuationAmount, afterStageMoney.returnRate)}
            accent="text-amber-200"
          />
          <StatCard label="남는 판매수익" value={formatWon(saveData.cashBalance - amount)} />
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onConfirm(amount)}
          className="rounded-lg bg-rose-300 px-5 py-4 text-lg font-black text-rose-950 transition hover:bg-rose-200 focus:outline-none focus:ring-2 focus:ring-rose-100"
        >
          추매하고 판정
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-600 bg-slate-950/80 px-5 py-4 text-lg font-black text-slate-100 transition hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-300"
        >
          취소
        </button>
      </div>
    </section>
  );
}

function GameScreen({ game, saveData, onAction }) {
  const stage = STAGES[game.stage];
  const stageMoney = getStageMoney(game.stage, game.investmentAmount);
  const event = game.event;
  const maxAddBuy = Math.max(0, Math.floor(saveData.cashBalance));
  const defaultAddBuy = clampInvestment(Math.min(Math.round(game.investmentAmount * 0.5), maxAddBuy), maxAddBuy);
  const [isAddBuyOpen, setIsAddBuyOpen] = useState(false);
  const [addBuyAmount, setAddBuyAmount] = useState(defaultAddBuy);
  const actionRates = useMemo(
    () => ({
      buy: getActionRate(game.stage, 'buy', event, game.turnRateDelta),
      hold: getActionRate(game.stage, 'hold', event, game.turnRateDelta),
    }),
    [event, game.stage, game.turnRateDelta],
  );

  useEffect(() => {
    setAddBuyAmount(defaultAddBuy);
    if (maxAddBuy <= 0) setIsAddBuyOpen(false);
  }, [defaultAddBuy, maxAddBuy]);

  const effectClass =
    game.effect === 'success' ? 'success-pulse' : game.effect === 'fail' ? 'danger-shake' : '';

  return (
    <main className="min-h-screen px-3 py-4 text-slate-100 sm:px-5 sm:py-6">
      <div className="mx-auto grid max-w-6xl gap-4">
        <header className="rounded-lg border border-slate-700/80 bg-slate-950/82 p-4 shadow-2xl">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="text-xs font-bold text-teal-200">내꿈은 단타왕</div>
              <h1 className="mt-1 text-2xl font-black sm:text-4xl">{game.stockName}</h1>
            </div>
            <div className="rounded-md border border-amber-300/30 bg-amber-300/10 px-3 py-2 text-sm font-bold text-amber-100">
              보유 판매수익 {formatWon(saveData.cashBalance)}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            <StatCard label="현재 단계" value={`${game.stage}단계 ${stage.name}`} accent="text-teal-100" />
            <StatCard label="투입금" value={formatWon(game.investmentAmount)} />
            <StatCard
              label="현재 평가금액"
              value={formatValuationWithRate(stageMoney.valuationAmount, stageMoney.returnRate)}
              accent="text-amber-200"
            />
            <StatCard label="평가수익" value={formatSignedWon(stageMoney.profitAmount)} accent="text-emerald-200" />
            <StatCard label="현재 턴" value={`${game.turn}턴`} />
            <StatCard
              label="멘탈"
              value={`${game.mental}`}
              accent={game.mental <= 30 ? 'text-rose-300' : 'text-emerald-200'}
            />
          </div>
        </header>

        <section
          key={game.effectKey}
          className={`grid gap-4 rounded-lg border border-slate-700/80 bg-slate-950/82 p-4 shadow-2xl lg:grid-cols-[0.95fr_1.05fr] ${effectClass}`}
        >
          <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-slate-700/70 bg-slate-900/60 p-4">
            <StockVisual stage={game.stage} effect={game.effect} />
            <MarketPulsePanel stage={game.stage} turn={game.turn} effect={game.effect} />
          </div>

          <div className="flex flex-col justify-between gap-4">
            <div className="rounded-lg border border-slate-700 bg-slate-900/76 p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-black ${
                    event.group === 'positive'
                      ? 'bg-emerald-300 text-emerald-950'
                      : event.group === 'negative'
                        ? 'bg-rose-300 text-rose-950'
                        : 'bg-amber-300 text-amber-950'
                  }`}
                >
                  {event.group === 'positive' ? '긍정 이벤트' : event.group === 'negative' ? '부정 이벤트' : '특수 이벤트'}
                </span>
                <span className="text-xs font-bold text-slate-400">
                  {getRateEffectLabel(event)}
                </span>
                {game.turnRateDelta ? (
                  <span className="rounded-full bg-slate-950/70 px-3 py-1 text-xs font-bold text-amber-100">
                    이전 여파 성공률 {formatPercentDelta(game.turnRateDelta)}
                  </span>
                ) : null}
              </div>

              <h2 className="mt-4 text-3xl font-black text-slate-50 sm:text-4xl">
                {event.title}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-300 sm:text-lg">
                {event.description}
              </p>
              <p className="mt-5 rounded-md border border-slate-700 bg-slate-950/72 px-3 py-3 text-sm font-semibold text-slate-300">
                {game.lastMessage}
              </p>
            </div>

            <Disclaimer />
          </div>
        </section>

        {isAddBuyOpen && (
          <AddBuyPanel
            game={game}
            saveData={saveData}
            amount={addBuyAmount}
            onAmountChange={setAddBuyAmount}
            onConfirm={(amount) => {
              setIsAddBuyOpen(false);
              onAction('buy', amount);
            }}
            onCancel={() => setIsAddBuyOpen(false)}
          />
        )}

        <section className="grid gap-3 md:grid-cols-3">
          {Object.entries(ACTIONS).map(([key, action]) => {
            const isBuy = action.tone === 'danger';
            const isHold = action.tone === 'neutral';
            const rate = key === 'sell' ? null : key === 'buy' ? actionRates.buy : actionRates.hold;
            const isDisabled = (key === 'buy' && maxAddBuy <= 0) || (key === 'sell' && event.blockSell);

            return (
              <button
                key={key}
                type="button"
                disabled={isDisabled}
                onClick={() => {
                  if (key === 'buy') {
                    setIsAddBuyOpen(true);
                    return;
                  }
                  onAction(key);
                }}
                className={`rounded-lg border p-4 text-left transition hover:-translate-y-0.5 focus:outline-none focus:ring-2 ${
                  isBuy
                    ? 'border-rose-400/70 bg-rose-500/18 text-rose-50 shadow-danger hover:bg-rose-500/28 focus:ring-rose-200'
                    : isHold
                      ? 'border-sky-300/50 bg-slate-800/88 text-slate-50 hover:border-sky-200 hover:bg-slate-800 focus:ring-sky-200'
                      : 'border-emerald-300/60 bg-emerald-400/16 text-emerald-50 shadow-success hover:bg-emerald-400/24 focus:ring-emerald-200'
                } ${isDisabled ? 'cursor-not-allowed opacity-45 hover:translate-y-0 hover:bg-slate-900/70' : ''}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-2xl font-black">{action.label}</span>
                  {rate !== null && (
                    <span className="rounded-full bg-slate-950/58 px-3 py-1 text-sm font-black">
                      {rate}%
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{action.description}</p>
                {key === 'buy' && (
                  <p className="mt-2 text-xs font-bold text-rose-200">
                    {maxAddBuy > 0
                      ? `사용 가능 ${formatWon(maxAddBuy)}. 성공 시 단계 +2, 실패 시 단계 -2.`
                      : '보유 판매수익이 없어 추매할 수 없습니다.'}
                  </p>
                )}
                {key === 'hold' && (
                  <p className="mt-2 text-xs font-bold text-sky-200">기본 선택지입니다.</p>
                )}
                {key === 'sell' && (
                  <p className="mt-2 text-xs font-bold text-emerald-200">
                    {event.blockSell
                      ? '이번 턴은 익절할 수 없습니다.'
                      : '저장 후에도 다음 종목으로 계속할 수 있습니다.'}
                  </p>
                )}
              </button>
            );
          })}
        </section>
      </div>
    </main>
  );
}

function SettlementScreen({ outcome, saveData, onNextStock, onHome }) {
  const [showSales, setShowSales] = useState(false);
  const grade = getResultByReturn(outcome.returnRate);
  const endingLabel = ENDING_LABELS[outcome.reason] ?? '플레이 종료';
  const title = outcome.settled ? '정산 화면' : '결과 화면';

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-8 text-slate-100">
      <section className="market-grid w-full max-w-4xl rounded-lg border border-slate-700/80 bg-slate-950/84 p-5 shadow-2xl sm:p-8">
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="flex flex-col justify-center rounded-lg border border-slate-700/70 bg-slate-900/64 p-4">
            <StockVisual stage={clamp(outcome.stage, 0, 10)} effect={outcome.settled ? 'success' : 'fail'} />
            <div className="mt-4 rounded-md bg-slate-950/70 px-4 py-3 text-center text-sm font-bold text-slate-300">
              {endingLabel}
            </div>
          </div>

          <div>
            <div className="text-sm font-bold text-teal-200">{title}</div>
            <h1 className="mt-2 text-4xl font-black sm:text-5xl">{grade.title}</h1>
            <p className="mt-3 text-lg leading-relaxed text-slate-300">{grade.comment}</p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <StatCard label="판매 종목명" value={outcome.stockName} />
              <StatCard label="투입금" value={formatWon(outcome.investmentAmount)} />
              <StatCard
                label="판매수익"
                value={formatWon(outcome.saleRevenue)}
                accent={outcome.settled ? 'text-amber-200' : 'text-rose-300'}
              />
              <StatCard
                label="평가수익"
                value={formatSignedWon(outcome.profitAmount)}
                accent={outcome.profitAmount >= 0 ? 'text-emerald-200' : 'text-rose-300'}
              />
              <StatCard
                label="최종 평가금액"
                value={formatValuationWithRate(outcome.valuationAmount, outcome.returnRate)}
              />
              <StatCard label="도달 단계" value={`${outcome.peakStage}단계 ${STAGES[outcome.peakStage].name}`} />
              <StatCard label="보유 판매수익" value={formatWon(saveData.cashBalance)} accent="text-amber-100" />
              <StatCard label="최고 기록" value={formatWon(saveData.highScore)} accent="text-teal-100" />
            </div>

            {outcome.isNewBestSale && (
              <div className="mt-4 rounded-lg border border-amber-200/50 bg-amber-300/12 px-4 py-3 text-sm font-black text-amber-100">
                최고 단일 판매수익을 새로 세웠습니다.
              </div>
            )}

            {!outcome.settled && (
              <div className="mt-4 rounded-lg border border-rose-300/40 bg-rose-400/10 px-4 py-3 text-sm font-bold text-rose-100">
                이 종목은 정산되지 않았습니다. 투입금은 돌아오지 않고 남은 보유 판매수익만 유지됩니다.
              </div>
            )}

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={onNextStock}
                className="rounded-lg bg-teal-300 px-5 py-4 text-lg font-black text-slate-950 transition hover:bg-teal-200 focus:outline-none focus:ring-2 focus:ring-teal-100"
              >
                다음 종목
              </button>
              <button
                type="button"
                onClick={() => setShowSales((value) => !value)}
                className="rounded-lg border border-slate-600 bg-slate-900 px-5 py-4 text-lg font-black text-slate-100 transition hover:border-amber-200 hover:text-amber-100 focus:outline-none focus:ring-2 focus:ring-amber-100"
              >
                판매수익 보기
              </button>
            </div>

            <button
              type="button"
              onClick={onHome}
              className="mt-3 w-full rounded-lg border border-slate-700 bg-slate-950/76 px-5 py-3 text-sm font-bold text-slate-300 transition hover:border-slate-500 hover:text-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-300"
            >
              처음 화면
            </button>
          </div>
        </div>

        {showSales && (
          <div className="mt-5">
            <SalesRecordPanel saveData={saveData} />
          </div>
        )}
      </section>
    </main>
  );
}

export default function App() {
  const [screen, setScreen] = useState('start');
  const [saveData, setSaveData] = useState(() => createEmptySaveData());
  const [game, setGame] = useState(() => makeInitialGame());
  const [outcome, setOutcome] = useState(null);

  useEffect(() => {
    setSaveData(loadSaveData());
  }, []);

  function writeSaveData(nextSaveData) {
    persistSaveData(nextSaveData);
    setSaveData(nextSaveData);
  }

  function requestNewStock() {
    if (saveData.cashBalance > 0) {
      setOutcome(null);
      setScreen('invest');
      return;
    }

    const nextSaveData = {
      ...saveData,
      cashBalance: STARTING_CASH,
      lastSavedAt: new Date().toISOString(),
    };
    writeSaveData(nextSaveData);
    setOutcome(null);
    setScreen('invest');
  }

  function showSaveData() {
    setOutcome(null);
    setScreen('save');
  }

  function startInvestedGame(amount) {
    const investmentAmount = clampInvestment(amount, saveData.cashBalance);
    if (investmentAmount <= 0) {
      requestNewStock();
      return;
    }

    const nextSaveData = {
      ...saveData,
      cashBalance: saveData.cashBalance - investmentAmount,
      lastSavedAt: new Date().toISOString(),
    };
    writeSaveData(nextSaveData);
    setGame(makeInitialGame(investmentAmount, false));
    setOutcome(null);
    setScreen('game');
  }

  function commitOutcome(partial) {
    const settled = Boolean(partial.settled);
    const stage = clamp(partial.stage ?? game.stage, 0, 10);
    const peakStage = clamp(partial.peakStage ?? Math.max(game.peakStage, stage), 0, 10);
    const returnRate = partial.returnRate ?? (settled ? STAGES[stage].returnRate : -100);
    const investmentAmount = partial.investmentAmount ?? game.investmentAmount ?? BASE_PRINCIPAL;
    const money = getMoneyByReturn(returnRate, settled, investmentAmount);
    const baseSaveData = partial.saveDataOverride ?? saveData;
    let nextSaveData = baseSaveData;
    let isNewBestSale = false;

    if (settled) {
      isNewBestSale = money.saleRevenue > baseSaveData.bestSaleRevenue;
      const nextCashBalance = baseSaveData.cashBalance + money.saleRevenue;
      nextSaveData = {
        cashBalance: nextCashBalance,
        highScore: Math.max(baseSaveData.highScore, nextCashBalance),
        bestSaleRevenue: Math.max(baseSaveData.bestSaleRevenue, money.saleRevenue),
        settledTrades: baseSaveData.settledTrades + 1,
        lastSavedAt: new Date().toISOString(),
      };
      writeSaveData(nextSaveData);
    }

    setOutcome({
      stockName: game.stockName,
      investmentAmount,
      isSeedMoney: game.isSeedMoney,
      stage,
      peakStage,
      returnRate,
      mental: partial.mental ?? game.mental,
      reason: partial.reason,
      settled,
      isNewBestSale,
      ...money,
    });
    setScreen('result');
  }

  function settleCurrent(reason, partial = {}) {
    const stage = clamp(partial.stage ?? game.stage, 0, 10);
    commitOutcome({
      ...partial,
      reason,
      settled: true,
      stage,
      peakStage: clamp(partial.peakStage ?? Math.max(game.peakStage, stage), 0, 10),
      returnRate: STAGES[stage].returnRate,
    });
  }

  function endCurrent(reason, partial = {}) {
    commitOutcome({
      ...partial,
      reason,
      settled: false,
      returnRate: partial.returnRate ?? -100,
    });
  }

  function handleAction(action, requestedAddBuyAmount = 0) {
    const event = game.event;

    if (event.instantGameOver) {
      endCurrent('delisting', {
        mental: 0,
        stage: game.stage,
        peakStage: game.peakStage,
      });
      return;
    }

    if (action === 'sell' && event.blockSell) {
      setGame((current) => ({
        ...current,
        lastMessage: '호가창 먹통으로 익절 주문이 들어가지 않습니다.',
        effect: 'fail',
        effectKey: current.effectKey + 1,
      }));
      return;
    }

    if (action === 'sell') {
      settleCurrent('take-profit');
      return;
    }

    if (event.haltOnRiskAction) {
      endCurrent('halt', {
        stage: game.stage,
        peakStage: game.peakStage,
      });
      return;
    }

    let actionInvestmentAmount = game.investmentAmount;
    let actionSaveData = saveData;
    let addBuyAmount = 0;

    if (action === 'buy') {
      addBuyAmount = clampInvestment(requestedAddBuyAmount, saveData.cashBalance);

      if (addBuyAmount <= 0) {
        setGame((current) => ({
          ...current,
          lastMessage: '보유 판매수익이 없어 추매할 수 없습니다. 존버나 익절을 선택해야 합니다.',
          effect: 'fail',
          effectKey: current.effectKey + 1,
        }));
        return;
      }

      actionInvestmentAmount = game.investmentAmount + addBuyAmount;
      actionSaveData = {
        ...saveData,
        cashBalance: saveData.cashBalance - addBuyAmount,
        lastSavedAt: new Date().toISOString(),
      };
      writeSaveData(actionSaveData);
    }

    if (event.resetStage) {
      const nextMental = game.mental - (event.mentalDamage ?? 25);

      if (nextMental <= 0) {
        endCurrent('mental', {
          stage: 0,
          peakStage: game.peakStage,
          mental: 0,
          investmentAmount: actionInvestmentAmount,
          saveDataOverride: actionSaveData,
        });
        return;
      }

      const nextRiskTurns = Math.max(0, game.riskTurns - 1);
      setGame((current) => {
        const nextTurn = current.turn + 1;
        return {
          ...current,
          investmentAmount: actionInvestmentAmount,
          stage: 0,
          turn: nextTurn,
          mental: nextMental,
          riskTurns: nextRiskTurns,
          turnRateDelta: event.nextTurnRateDelta ?? 0,
          event: getEvent({ riskTurns: nextRiskTurns, stage: 0, turn: nextTurn }),
          lastMessage: `${addBuyAmount > 0 ? `추매 ${formatWon(addBuyAmount)} 체결 직후 ` : ''}작전 종료로 단계가 0으로 초기화되었습니다.`,
          effect: 'fail',
          effectKey: current.effectKey + 1,
        };
      });
      return;
    }

    if (event.directStageDelta) {
      const nextStage = game.stage + event.directStageDelta;
      const nextMental = game.mental - (event.mentalDamage ?? 20);

      if (nextStage < 0) {
        endCurrent('collapse', {
          stage: 0,
          peakStage: game.peakStage,
          mental: Math.max(0, nextMental),
          investmentAmount: actionInvestmentAmount,
          saveDataOverride: actionSaveData,
        });
        return;
      }

      if (nextMental <= 0) {
        endCurrent('mental', {
          stage: nextStage,
          peakStage: game.peakStage,
          mental: 0,
          investmentAmount: actionInvestmentAmount,
          saveDataOverride: actionSaveData,
        });
        return;
      }

      const nextRiskTurns = Math.max(0, game.riskTurns - 1);
      const nextPeakStage = Math.max(game.peakStage, nextStage);
      setGame((current) => {
        const nextTurn = current.turn + 1;
        return {
          ...current,
          investmentAmount: actionInvestmentAmount,
          stage: nextStage,
          peakStage: nextPeakStage,
          turn: nextTurn,
          mental: nextMental,
          riskTurns: nextRiskTurns,
          turnRateDelta: event.nextTurnRateDelta ?? 0,
          event: getEvent({ riskTurns: nextRiskTurns, stage: nextStage, turn: nextTurn }),
          lastMessage: `${addBuyAmount > 0 ? `추매 ${formatWon(addBuyAmount)} 체결 직후 ` : ''}${event.title} 충격으로 ${Math.abs(event.directStageDelta)}단계 하락했습니다.`,
          effect: 'fail',
          effectKey: current.effectKey + 1,
        };
      });
      return;
    }

    const successRate = getActionRate(game.stage, action, event, game.turnRateDelta);
    const isSuccess = Math.random() * 100 < successRate;
    let stageDelta = getStageDeltaForAction(event, action, isSuccess);

    if (isSuccess) {
      if (event.volatility) stageDelta += 1;
    } else {
      if (event.volatility) stageDelta -= 1;
    }

    let rescued = false;

    if (!isSuccess && event.rescueChanceOnFail && Math.random() * 100 < event.rescueChanceOnFail) {
      rescued = true;
      stageDelta = 0;
    }

    let nextStage = game.stage + stageDelta;
    let nextMental = game.mental;
    const actionPrefix = addBuyAmount > 0 ? `추매 ${formatWon(addBuyAmount)} 체결. ` : '';
    let message = isSuccess
      ? `${actionPrefix}${ACTIONS[action].label} 성공. ${Math.abs(stageDelta)}단계 상승했습니다.`
      : `${actionPrefix}${ACTIONS[action].label} 실패. ${Math.abs(stageDelta)}단계 하락했습니다.`;

    if (rescued) {
      message = `${actionPrefix}${ACTIONS[action].label} 실패 직전, 동시호가 기적으로 하락을 피했습니다.`;
    }

    if (!isSuccess) {
      const mentalLoss = 10 + (event.mentalDamage ?? 0);
      nextMental -= rescued ? Math.max(5, Math.floor(mentalLoss / 2)) : mentalLoss;

      if (!rescued && event.instantGameOverChanceOnFail && Math.random() * 100 < event.instantGameOverChanceOnFail) {
        endCurrent('collapse', {
          stage: clamp(nextStage, 0, 10),
          peakStage: game.peakStage,
          mental: Math.max(0, nextMental),
          investmentAmount: actionInvestmentAmount,
          saveDataOverride: actionSaveData,
        });
        return;
      }
    }

    if (event.nextTurnStageDelta) {
      nextStage += event.nextTurnStageDelta;
      message += ` ${event.title} 여파로 ${Math.abs(event.nextTurnStageDelta)}단계 ${
        event.nextTurnStageDelta > 0 ? '상승' : '하락'
      }했습니다.`;
    }

    if (nextMental <= 0) {
      endCurrent('mental', {
        stage: clamp(nextStage, 0, 10),
        peakStage: game.peakStage,
        mental: 0,
        investmentAmount: actionInvestmentAmount,
        saveDataOverride: actionSaveData,
      });
      return;
    }

    if (nextStage < 0) {
      endCurrent('collapse', {
        stage: 0,
        peakStage: game.peakStage,
        mental: nextMental,
        investmentAmount: actionInvestmentAmount,
        saveDataOverride: actionSaveData,
      });
      return;
    }

    if (nextStage >= 10) {
      settleCurrent('tenbagger', {
        stage: 10,
        peakStage: 10,
        mental: nextMental,
        investmentAmount: actionInvestmentAmount,
        saveDataOverride: actionSaveData,
      });
      return;
    }

    const nextRiskTurns = event.riskNextTurn ? 2 : Math.max(0, game.riskTurns - 1);
    const nextTurn = game.turn + 1;
    const nextEvent = getEvent({ riskTurns: nextRiskTurns, stage: nextStage, turn: nextTurn });
    const nextPeakStage = Math.max(game.peakStage, nextStage);

    setGame((current) => ({
      ...current,
      investmentAmount: actionInvestmentAmount,
      stage: nextStage,
      peakStage: nextPeakStage,
      turn: nextTurn,
      mental: nextMental,
      riskTurns: nextRiskTurns,
      turnRateDelta: event.nextTurnRateDelta ?? 0,
      event: nextEvent,
      lastMessage: message,
      effect: isSuccess ? 'success' : 'fail',
      effectKey: current.effectKey + 1,
    }));
  }

  if (screen === 'start') {
    return <StartScreen saveData={saveData} onStart={showSaveData} />;
  }

  if (screen === 'save') {
    return (
      <SaveDataScreen
        saveData={saveData}
        onContinue={requestNewStock}
        onHome={() => setScreen('start')}
      />
    );
  }

  if (screen === 'invest') {
    return (
      <InvestmentScreen
        saveData={saveData}
        onInvest={startInvestedGame}
        onHome={() => setScreen('start')}
      />
    );
  }

  if (screen === 'result' && outcome) {
    return (
      <SettlementScreen
        outcome={outcome}
        saveData={saveData}
        onNextStock={requestNewStock}
        onHome={() => setScreen('start')}
      />
    );
  }

  return <GameScreen game={game} saveData={saveData} onAction={handleAction} />;
}
