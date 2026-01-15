import { PrismaClient, UserRole, SubscriptionPlan, CampaignStatus, CampaignObjective } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting seed...');

  // Create demo organization
  const organization = await prisma.organization.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      name: 'Demo Organization',
      subscriptionPlan: SubscriptionPlan.PRO,
      billingEmail: 'billing@demo.com',
    },
  });

  console.log('Created organization:', organization.name);

  // Create demo admin user
  const passwordHash = await bcrypt.hash('Admin@123', 12);
  
  const adminUser = await prisma.user.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      email: 'admin@demo.com',
      passwordHash,
      firstName: 'Admin',
      lastName: 'User',
      role: UserRole.ADMIN,
      organizationId: organization.id,
      isActive: true,
      emailVerified: true,
    },
  });

  console.log('Created admin user:', adminUser.email);

  // Create notification preferences
  await prisma.notificationPreference.upsert({
    where: { userId: adminUser.id },
    update: {},
    create: {
      userId: adminUser.id,
    },
  });

  // Create demo manager user
  const managerPasswordHash = await bcrypt.hash('Manager@123', 12);
  
  const managerUser = await prisma.user.upsert({
    where: { id: '00000000-0000-0000-0000-000000000002' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000002',
      email: 'manager@demo.com',
      passwordHash: managerPasswordHash,
      firstName: 'Manager',
      lastName: 'User',
      role: UserRole.MANAGER,
      organizationId: organization.id,
      isActive: true,
      emailVerified: true,
    },
  });

  console.log('Created manager user:', managerUser.email);

  await prisma.notificationPreference.upsert({
    where: { userId: managerUser.id },
    update: {},
    create: {
      userId: managerUser.id,
    },
  });

  console.log('Seed completed successfully!');
  console.log('\nDemo credentials:');
  console.log('Admin - Email: admin@demo.com, Password: Admin@123');
  console.log('Manager - Email: manager@demo.com, Password: Manager@123');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

