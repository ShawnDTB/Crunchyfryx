export const rules = {
    offlineSeconds: 4 * 3600,
    maxBatch: 40,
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
        tap: 0,
        passive: 6,
        max: 60,
        prerequisite: 'peeler'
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
    }
];
export const milestones = [
    '100000',
    '1000000',
    '10000000'
];
