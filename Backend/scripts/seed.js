/**
 * Seed reference data + dev users:
 * - departments (master list for Add Lecture dropdown)
 * - systemSettings (DEFAULT_AMOUNT_PER_SESSION for coordinator UI default)
 * - Coordinator + sample POP + sample HOD (known credentials)
 *
 * Run: npm run seed
 *
 * Requires .env with MONGO_URI (same as server).
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Department from '../models/Department.js';
import SystemSetting from '../models/SystemSetting.js';
import { SETTINGS_KEYS } from '../constants/index.js';

const ROUNDS = Number(process.env.BCRYPT_ROUNDS) || 10;

/** Codes are unique; names must match lecture/user department strings and the FE select values. */
const SEED_DEPARTMENTS = [
  { code: 'CSE', name: 'Computer Science' },
  { code: 'ECE', name: 'Electronics' },
  { code: 'ME', name: 'Mechanical' },
  { code: 'CE', name: 'Civil' },
  { code: 'EE', name: 'Electrical' },
  /** Matches coordinator seed `department` */
  { code: 'ADMIN', name: 'Administration' },
];

const SEED = {
  coordinator: {
    name: 'Coordinator User',
    email: 'coordinator@vnrvjiet.in',
    passwordPlain: 'coordinator123',
    role: 'COORDINATOR',
    employeeId: 'COORD001',
    department: 'Administration',
    phone: '+919876543210',
    designation: 'Academic Coordinator',
  },
  pop: {
    name: 'Dr. Rajesh Kumar',
    email: 'pop001@vnrvjiet.in',
    passwordPlain: 'pop123',
    role: 'POP',
    popId: 'POP001',
    department: 'Computer Science',
    phone: '+919876543211',
    designation: 'Professor of Practice',
  },
  hod: {
    name: 'Prof. Srinivas Rao',
    email: 'hod.cse@vnrvjiet.in',
    passwordPlain: 'hod123',
    role: 'HOD',
    employeeId: 'HOD001',
    department: 'Computer Science',
    phone: '+919876543212',
    designation: 'Head of Department',
  },
};

async function hash(plain) {
  return bcrypt.hash(plain, ROUNDS);
}

async function upsertDepartments() {
  const results = [];
  for (const { code, name } of SEED_DEPARTMENTS) {
    const doc = await Department.findOneAndUpdate(
      { code },
      { $set: { name, isActive: true } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    results.push({ code, name, id: doc._id.toString() });
  }
  return results;
}

async function upsertDefaultAmountSetting() {
  const key = SETTINGS_KEYS.DEFAULT_AMOUNT_PER_SESSION;
  await SystemSetting.findOneAndUpdate(
    { key },
    {
      $set: {
        value: 10000,
        dataType: 'number',
        category: 'LECTURE',
        description: 'Default amount per session (honorarium) in INR',
        isEditable: true,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

async function upsertUser(data, createdById = null) {
  const password = await hash(data.passwordPlain);
  const { passwordPlain, ...rest } = data;
  const emailLower = rest.email.toLowerCase();

  let filter;
  if (rest.role === 'POP') {
    filter = {
      $or: [{ popId: rest.popId }, { email: emailLower }],
    };
  } else {
    filter = { email: emailLower };
  }

  const doc = {
    ...rest,
    email: emailLower,
    password,
    status: 'ACTIVE',
    ...(createdById ? { createdBy: createdById } : {}),
  };

  const existing = await User.findOne(filter);
  if (existing) {
    existing.password = password;
    existing.name = doc.name;
    existing.email = emailLower;
    existing.department = doc.department;
    existing.phone = doc.phone;
    existing.designation = doc.designation;
    if (rest.role === 'POP' && rest.popId) existing.popId = rest.popId;
    if (rest.employeeId) existing.employeeId = rest.employeeId;
    if (createdById) existing.createdBy = createdById;
    await existing.save();
    return { user: existing, created: false };
  }

  const user = await User.create(doc);
  return { user, created: true };
}

async function main() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error('Missing MONGO_URI in .env');
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log('Connected to MongoDB\n');

  const depts = await upsertDepartments();
  console.log('--- Departments (upserted by code) ---\n');
  depts.forEach((d) => console.log(`  ${d.code}: ${d.name}`));
  console.log('');

  await upsertDefaultAmountSetting();
  console.log(
    '--- System setting ---\n',
    `  ${SETTINGS_KEYS.DEFAULT_AMOUNT_PER_SESSION} = 10000\n`
  );

  const coordResult = await upsertUser(SEED.coordinator);
  const coordId = coordResult.user._id;

  const popResult = await upsertUser(
    { ...SEED.pop, passwordPlain: SEED.pop.passwordPlain },
    coordId
  );

  const hodResult = await upsertUser(
    { ...SEED.hod, passwordPlain: SEED.hod.passwordPlain },
    coordId
  );

  console.log('--- Seed users (login identifiers) ---\n');

  console.log('COORDINATOR');
  console.log('  Identifier:', SEED.coordinator.email);
  console.log('  Password: ', SEED.coordinator.passwordPlain);
  console.log('  ', coordResult.created ? '(created)' : '(updated)');

  console.log('\nPOP');
  console.log('  Identifier:', SEED.pop.popId, '(or', SEED.pop.email + ')');
  console.log('  Password: ', SEED.pop.passwordPlain);
  console.log('  ', popResult.created ? '(created)' : '(updated)');

  console.log('\nHOD');
  console.log('  Identifier:', SEED.hod.email);
  console.log('  Password: ', SEED.hod.passwordPlain);
  console.log('  ', hodResult.created ? '(created)' : '(updated)');

  console.log('\nUse: POST /api/v1/auth/login with { "identifier", "password" }\n');

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
