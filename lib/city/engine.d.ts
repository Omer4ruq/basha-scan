/** Boots a city ("dhaka" or "chittagong") on #city and returns a cleanup function. `arrive` descends into it from above. */
export function startCity(cityId?: string, opts?: { arrive?: boolean }): () => void;
