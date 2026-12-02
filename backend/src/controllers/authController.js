import bcrypt from 'bcryptjs';
import { createUser, findUserByEmail } from '../services/dataStore.js';
import { signToken } from '../middleware/auth.js';
import { loginSchema, registerSchema } from '../utils/validators.js';

export async function login(req, res) {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid credentials format', details: parsed.error.flatten() });
  }

  const { email, password } = parsed.data;
  const user = await findUserByEmail(email);
  if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const token = signToken(user);
  return res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      teamId: user.teamId || null,
    },
  });
}

export async function register(req, res) {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
  }

  const { name, email, password } = parsed.data;
  const existing = await findUserByEmail(email);
  if (existing) {
    return res.status(409).json({ error: 'Email already registered' });
  }

  const user = {
    id: `USR-${Date.now()}`,
    name,
    email: email.toLowerCase(),
    role: 'citizen', // Self-registration always defaults to citizen
    teamId: null,
    passwordHash: bcrypt.hashSync(password, 8),
  };

  await createUser(user);
  const token = signToken(user);

  return res.status(201).json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      teamId: null,
    },
  });
}

export async function getMe(req, res) {
  return res.json({ user: req.user });
}
