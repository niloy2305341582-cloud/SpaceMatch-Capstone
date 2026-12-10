import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('SpaceMatch@123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@spacematch.demo' },
    update: { passwordHash, role: 'ADMIN', isActive: true },
    create: { name: 'SpaceMatch Admin', email: 'admin@spacematch.demo', passwordHash, role: 'ADMIN' },
  });
  const owner = await prisma.user.upsert({
    where: { email: 'owner@spacematch.demo' },
    update: { passwordHash, role: 'OWNER', isActive: true },
    create: { name: 'Demo Space Owner', email: 'owner@spacematch.demo', passwordHash, role: 'OWNER', phone: '+880 1700-000001' },
  });
  await prisma.user.upsert({
    where: { email: 'renter@spacematch.demo' },
    update: { passwordHash, role: 'RENTER', isActive: true },
    create: { name: 'Rahim Ahmed', email: 'renter@spacematch.demo', passwordHash, role: 'RENTER', phone: '+880 1700-000002' },
  });

  const samples = [
    { name: 'Uttara Corner Food Stall', location: 'Uttara', address: 'Sector 7, Uttara, Dhaka', rent: 12000, size: 120, businessType: 'Food Stall', facilities: ['Electricity', 'Water', 'Washroom'], minDurationMonths: 3, maxDurationMonths: 24, description: 'A compact street-facing commercial unit with good pedestrian access. Suitable for a small food stall, takeaway counter or coffee kiosk.', images: ['https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&q=85'] },
    { name: 'Mirpur Market Retail Unit', location: 'Mirpur', address: 'Mirpur 10, Dhaka', rent: 10000, size: 100, businessType: 'Retail Shop', facilities: ['Electricity', 'Water'], minDurationMonths: 6, maxDurationMonths: 36, description: 'A practical retail unit inside a busy local market. Suitable for clothing, accessories and daily-use products.', images: ['https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=85'] },
    { name: 'Dhanmondi Food Kiosk', location: 'Dhanmondi', address: 'Road 8, Dhanmondi, Dhaka', rent: 18000, size: 150, businessType: 'Food Stall', facilities: ['Water', 'Washroom', 'Parking'], minDurationMonths: 3, maxDurationMonths: 18, description: 'A larger kiosk-style space in a busy commercial area. Works well for a snack bar, dessert counter or takeaway concept.', images: ['https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=85'] },
    { name: 'Uttara Mini Retail Space', location: 'Uttara', address: 'Sector 4, Uttara, Dhaka', rent: 14000, size: 140, businessType: 'Retail Shop', facilities: ['Electricity', 'Water', 'Parking'], minDurationMonths: 6, maxDurationMonths: 36, description: 'A bright, flexible retail space with parking access and basic facilities. Suitable for a boutique or specialty shop.', images: ['https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?auto=format&fit=crop&w=1200&q=85'] },
    { name: 'Banani Compact Business Kiosk', location: 'Banani', address: 'Road 11, Banani, Dhaka', rent: 15000, size: 110, businessType: 'Kiosk', facilities: ['Electricity', 'Washroom'], minDurationMonths: 3, maxDurationMonths: 24, description: 'A small kiosk for a service counter, accessories, mobile repair or a compact business concept.', images: ['https://images.unsplash.com/photo-1528698827591-e19ccd7bc23d?auto=format&fit=crop&w=1200&q=85'] },
    { name: 'Mohammadpur Studio Shop', location: 'Mohammadpur', address: 'Town Hall area, Mohammadpur, Dhaka', rent: 9000, size: 90, businessType: 'Salon', facilities: ['Electricity', 'Water', 'Washroom'], minDurationMonths: 6, maxDurationMonths: 24, description: 'An affordable small unit for a compact salon, beauty studio or personal-care service.', images: ['https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1200&q=85'] },
  ];

  for (const item of samples) {
    await prisma.space.upsert({
      where: { id: `seed-${item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` },
      update: { ...item, ownerId: owner.id, status: 'APPROVED', isAvailable: true },
      create: { id: `seed-${item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, ...item, ownerId: owner.id, status: 'APPROVED', isAvailable: true },
    });
  }
  console.log(`Seeded demo accounts and ${samples.length} approved listings. Admin: ${admin.email}`);
}

main().catch((error) => { console.error(error); process.exit(1); }).finally(async () => prisma.$disconnect());
