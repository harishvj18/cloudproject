import {
  listResources,
  getResourceById,
  createResource,
  updateResource,
  deleteResource,
} from '../services/dataStore.js';
import { createResourceSchema, updateResourceSchema } from '../utils/validators.js';

export async function getResources(req, res) {
  const { type, status } = req.query;
  let items = await listResources();
  if (type && type !== 'all') {
    items = items.filter((r) => r.type === type);
  }
  if (status && status !== 'all') {
    items = items.filter((r) => r.status === status);
  }
  return res.json({ resources: items, count: items.length });
}

export async function addResource(req, res) {
  const parsed = createResourceSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid resource payload', details: parsed.error.flatten() });
  }

  const prefixMap = {
    ambulance: 'AMB',
    fire_truck: 'FIRE',
    rescue_boat: 'BOAT',
    police_unit: 'POL',
  };
  const prefix = prefixMap[parsed.data.type] || 'UNIT';
  const id = `RES-${prefix}-${Math.floor(10 + Math.random() * 89)}${Date.now().toString().slice(-2)}`;

  const resource = await createResource({
    id,
    ...parsed.data,
  });

  return res.status(201).json({ resource });
}

export async function editResource(req, res) {
  const parsed = updateResourceSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid update payload', details: parsed.error.flatten() });
  }

  const existing = await getResourceById(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Resource not found' });
  }

  const updated = await updateResource(req.params.id, {
    ...parsed.data,
    location: parsed.data.location
      ? { ...existing.location, ...parsed.data.location }
      : existing.location,
  });
  return res.json({ resource: updated });
}

export async function removeResource(req, res) {
  const existing = await getResourceById(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Resource not found' });
  }
  await deleteResource(req.params.id);
  return res.json({ deleted: true, id: req.params.id });
}
