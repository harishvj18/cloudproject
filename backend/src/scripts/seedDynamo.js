import dotenv from 'dotenv';
dotenv.config();

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import {
  SEED_INCIDENTS,
  SEED_RESOURCES,
  SEED_TEAMS,
  createSeedUsers,
} from '../data/seedData.js';

const client = new DynamoDBClient({ region: process.env.AWS_REGION || 'ap-south-1' });
const docClient = DynamoDBDocumentClient.from(client);

async function seedTable(tableName, items) {
  console.log(`Seeding ${items.length} items into ${tableName}...`);
  for (const item of items) {
    await docClient.send(new PutCommand({ TableName: tableName, Item: item }));
  }
}

async function run() {
  await seedTable(process.env.DYNAMODB_INCIDENTS_TABLE || 'EmergencyIncidents', SEED_INCIDENTS);
  await seedTable(process.env.DYNAMODB_RESOURCES_TABLE || 'EmergencyResources', SEED_RESOURCES);
  await seedTable(process.env.DYNAMODB_TEAMS_TABLE || 'EmergencyTeams', SEED_TEAMS);
  await seedTable(process.env.DYNAMODB_USERS_TABLE || 'EmergencyUsers', createSeedUsers());
  console.log('DynamoDB seed complete.');
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
