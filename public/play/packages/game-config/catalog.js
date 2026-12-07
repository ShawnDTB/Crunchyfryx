export const rules = {
    offlineSeconds: 4 * 3600,
    maxBatch: 40,
    maxSteps: 20,
    tapsPerSecond: 8,
    scaleBase: 100
};
export const upgrades = [
    {
        id: 'basket',
        name: 'Fry Basket',
        description: 'Room for one more fry in every serving.',
        baseCost: 8,
        scale: 145,
        lateScale: 118,
        tap: 1,
        passive: 0,
        max: 40
    },
    {
        id: 'peeler',
        name: 'Potato Peeler',
        description: 'Keeps the prep counter moving while you rest.',
        baseCost: 20,
        scale: 138,
        lateScale: 112,
        tap: 0,
        passive: 1,
        max: 60
    },
    {
        id: 'seasoning',
        name: 'Secret Seasoning',
        description: 'A little extra crunch in every handful.',
        baseCost: 70,
        scale: 150,
        lateScale: 122,
        tap: 4,
        passive: 0,
        max: 35,
        prerequisite: 'basket'
    },
    {
        id: 'fryer',
        name: 'Automatic Fryer',
        description: 'Drops a fresh batch into the basket every second.',
        baseCost: 115,
        scale: 142,
        lateScale: 117,
        tap: 0,
        passive: 6,
        max: 60,
        prerequisite: 'peeler'
    },
    {
        id: 'golden',
        name: 'Golden Potato',
        description: 'Serve a golden handful with every tap.',
        baseCost: 525,
        scale: 155,
        lateScale: 128,
        tap: 20,
        passive: 0,
        max: 30,
        prerequisite: 'seasoning'
    },
    {
        id: 'industrial',
        name: 'Industrial Fryer',
        description: 'Run a second line of fryers around the clock.',
        baseCost: 950,
        scale: 148,
        lateScale: 120,
        tap: 0,
        passive: 45,
        max: 45,
        prerequisite: 'fryer'
    }
];
export const achievements = [
    {
        at: '1',
        name: 'First fry'
    },
    {
        at: '100',
        name: 'Lunch rush'
    },
    {
        at: '1000',
        name: 'Kitchen regular'
    },
    {
        at: '10000',
        name: 'House favorite'
    },
    {
        at: '100000',
        name: 'Golden touch'
    },
    {
        at: '1000000',
        name: 'Million fry club'
    }
];
export const milestones = [
    '100000',
    '1000000',
    '10000000'
];
