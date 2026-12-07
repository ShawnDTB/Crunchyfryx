import { upgrades, rules } from '../game-config/catalog.js?v=guide11';
export function fresh(now) {
    return {
        version: 1,
        balance: '0',
        lifetime: '0',
        levels: {},
        settled: now,
        remainder: 0
    };
}
export function valid(s) {
    return !!s && s.version === 1 && [
        s.balance,
        s.lifetime
    ].every((v)=>typeof v === 'string' && /^(0|[1-9]\d{0,79})$/.test(v)) && BigInt(s.balance) <= BigInt(s.lifetime) && Number.isSafeInteger(s.settled) && s.settled >= 0 && Number.isInteger(s.remainder) && s.remainder >= 0 && s.remainder < 1000 && !!s.levels && typeof s.levels === 'object' && !Array.isArray(s.levels) && Object.entries(s.levels).every(([id, n])=>{
        const item = upgrades.find((u)=>u.id === id);
        return item && Number.isInteger(n) && n >= 0 && n <= item.max;
    });
}
export function kitchenBonus(s) {
    return upgrades.reduce((bonus, item)=>{
        const level = s.levels[item.id] ?? 0;
        return bonus + Math.floor(level / 5) * 5 + (level === item.max ? 15 : 0);
    }, 0);
}
export function rates(s) {
    let tap = 1, passive = 0;
    for (const u of upgrades){
        const n = s.levels[u.id] ?? 0;
        tap += n * u.tap;
        passive += n * u.passive;
    }
    const multiplier = 100 + kitchenBonus(s);
    return {
        tap: Math.floor(tap * multiplier / 100),
        passive: Math.floor(passive * multiplier / 100)
    };
}
export function price(u, level) {
    let cost = BigInt(u.baseCost);
    for(let i = 0; i < level; i++)cost = (cost * BigInt(i < 2 ? u.scale : u.lateScale) + 99n) / 100n;
    return cost;
}
function earn(s, n) {
    return {
        ...s,
        balance: String(BigInt(s.balance) + n),
        lifetime: String(BigInt(s.lifetime) + n)
    };
}
export function settle(s, now) {
    const elapsed = Math.min(Math.max(0, now - s.settled), rules.offlineSeconds * 1000);
    const units = elapsed * rates(s).passive + s.remainder;
    return {
        ...earn(s, BigInt(Math.floor(units / 1000))),
        settled: Math.max(now, s.settled),
        remainder: units % 1000
    };
}
export function quote(u, level, balance, quantity) {
    const limit = Math.min(u.max - level, quantity);
    let cost = 0n, count = 0;
    while(count < limit){
        const next = cost + price(u, level + count);
        if (quantity === Infinity && count && next > balance) break;
        cost = next;
        count++;
    }
    return {
        count,
        cost
    };
}
export function apply(s, action, now) {
    const current = settle(s, now);
    if (action.kind === 'claim') return current;
    if (action.kind === 'batch') {
        let result = current;
        for (const step of action.steps){
            if (step.kind === 'serve') result = apply(result, step, now);
            else {
                if ((result.levels[step.item] ?? 0) !== step.level) throw Error('level_changed');
                for(let n = 0; n < step.count; n++)result = apply(result, {
                    kind: 'buy',
                    item: step.item
                }, now);
            }
        }
        return result;
    }
    if (action.kind === 'serve') {
        if (!Number.isInteger(action.count) || action.count < 1 || action.count > rules.maxBatch) throw Error('invalid_count');
        return earn(current, BigInt(action.count * rates(current).tap));
    }
    const u = upgrades.find((item)=>item.id === action.item);
    if (!u) throw Error('unknown_upgrade');
    const level = current.levels[u.id] ?? 0;
    if (level >= u.max || u.prerequisite && !current.levels[u.prerequisite]) throw Error('upgrade_locked');
    const cost = price(u, level);
    if (BigInt(current.balance) < cost) throw Error('more_fries_needed');
    return {
        ...current,
        levels: {
            ...current.levels,
            [u.id]: level + 1
        },
        balance: String(BigInt(current.balance) - cost)
    };
}
