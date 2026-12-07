import { Router } from 'express';

export const pincodeRouter = Router();

export interface PincodePlace {
  name: string;
  block: string;
  branchType: string;
  district: string;
  state: string;
}

export interface PincodeLookupResponse {
  found: boolean;
  pincode: string;
  state: string;
  district: string;
  places: PincodePlace[];
}

const pincodeCache = new Map<string, PincodeLookupResponse>();

pincodeRouter.get('/:pin', async (req, res) => {
  const pin = req.params.pin.trim();
  if (!/^\d{6}$/.test(pin)) {
    res.status(400).json({ error: 'PIN code must be 6 digits' });
    return;
  }

  const cached = pincodeCache.get(pin);
  if (cached) {
    res.json({ ...cached, cached: true });
    return;
  }

  try {
    const response = await fetch(`https://api.postalpincode.in/pincode/${pin}`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      res.json({ found: false, pincode: pin, state: '', district: '', places: [] });
      return;
    }

    const payload = (await response.json()) as Array<{
      Status?: string;
      PostOffice?: Array<{
        Name?: string;
        Block?: string;
        BranchType?: string;
        District?: string;
        State?: string;
      }> | null;
    }>;

    const first = payload?.[0];
    const postOffices = first?.Status === 'Success' && Array.isArray(first.PostOffice) ? first.PostOffice : [];

    if (postOffices.length === 0) {
      res.json({ found: false, pincode: pin, state: '', district: '', places: [] });
      return;
    }

    const seen = new Set<string>();
    const places: PincodePlace[] = [];
    for (const po of postOffices) {
      const name = (po.Name || '').trim();
      if (!name || seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());
      places.push({
        name,
        block: (po.Block || '').trim(),
        branchType: (po.BranchType || '').trim(),
        district: (po.District || '').trim(),
        state: (po.State || '').trim(),
      });
    }

    const result: PincodeLookupResponse = {
      found: places.length > 0,
      pincode: pin,
      state: places[0]?.state || '',
      district: places[0]?.district || '',
      places,
    };

    pincodeCache.set(pin, result);
    res.json({ ...result, cached: false });
  } catch {
    res.json({ found: false, pincode: pin, state: '', district: '', places: [] });
  }
});
