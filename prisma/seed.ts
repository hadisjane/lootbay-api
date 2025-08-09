import { PrismaClient, Role, ProductType } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seeding...');

  // Clear existing data
  console.log('🧹 Clearing existing data...');
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.user.deleteMany();
  await prisma.product.deleteMany();

  // Create users
  console.log('👥 Creating users...');
  const adminPassword = await bcrypt.hash('admin123', 10);
  const userPassword = await bcrypt.hash('user1234', 10);

  const admin = await prisma.user.create({
    data: {
      username: 'admin',
      email: 'admin@lootbay.com',
      password: adminPassword,
      role: Role.ADMIN,
      cart: {
        create: {}
      }
    },
    include: {
      cart: true
    }
  });

  const user = await prisma.user.create({
    data: {
      username: 'user',
      email: 'user@lootbay.com',
      password: userPassword,
      role: Role.USER,
      cart: {
        create: {}
      }
    },
    include: {
      cart: true
    }
  });

  // Create products
  console.log('Creating products...');
  const products = [
    {
      name: 'CS:GO AWP Dragon Lore',
      description: 'AWP | Dragon Lore — один из самых редких и дорогих скинов в CS:GO. Впервые появился в The Cobblestone Collection в 2014 году, доступной через сувенирные кейсы с турниров (например, ESL One: Cologne). Не нашел норм пнг =(',
      price: 158999.99,
      imageUrl: 'https://i.pinimg.com/originals/a6/c2/f0/a6c2f03d5f21dbd24166ba8211366f74.gif',
      type: ProductType.SKIN,
      stock: 5,
      isActive: true
    },
    {
      name: 'CS:GO M4A4 Howl',
      description: 'M4A4 | Howl — единственный скин в CS:GO со статусом Contraband (запрещённый). Он вышел в мае 2014 года, но спустя месяц был удалён из коллекции из-за плагиата арта (автор оригинального изображения подал жалобу).',
      price: 119999.99,
      imageUrl: 'https://community.cloudflare.steamstatic.com/economy/image/-9a81dlWLwJ2UUGcVs_nsVtzdOEdtWwKGZZLQHTxDZ7I56KU0Zwwo4NUX4oFJZEHLbXH5ApeO4YmlhxYQknCRvCo04DEVlxkKgpou-6kejhjxszFJTwT09S5g4yCmfDLP7LWnn8f6pIl2-yYp9SnjA23-BBuNW-iLI-XJgFsZQyG_VW2lOq918e8uszLn2wj5HeAvkVdtQ/1200fx628f',
      type: ProductType.SKIN,
      stock: 3,
      isActive: true
    },
    {
      name: 'CS:GO Case Key',
      description: 'Ключи — это предметы, которые используются для открытия кейсов. Каждый кейс требует свой конкретный ключ (например, "Chroma Case Key", "Gamma Case Key").',
      price: 199.99,
      imageUrl: 'https://community.steamstatic.com/economy/image/-9a81dlWLwJ2UUGcVs_nsVtzdOEdtWwKGZZLQHTxDZ7I56KU0Zwwo4NUX4oFJZEHLbXX7gNTPcUxuxpJSXPbQv2S1MDeXkh6LBBOieLreQE4g_CfI20b7tjmzNXYxK-hYOmHkj9QvpIg2OyVpdus0AW1_EQ9MnezetGj61oqPA/512fx384f',
      type: ProductType.KEY,
      stock: 100,
      isActive: true
    },
    {
      name: 'CS:GO Weapon Case',
      description: 'Кейсы с оружием — это контейнеры в CS:GO/CS2, которые содержат случайный скин для оружия. Чтобы открыть кейс, нужен соответствующий ключ (кроме редких исключений вроде кейсов с перчатками или капсул).',
      price: 79.99,
      imageUrl: 'https://steamcommunity-a.akamaihd.net/economy/image/-9a81dlWLwJ2UUGcVs_nsVtzdOEdtWwKGZZLQHTxDZ7I56KU0Zwwo4NUX4oFJZEHLbXU5A1PIYQNqhpOSV-fRPasw8rsUFJ5KBFZv668FFU0naHKIj9D7oTgl4LelaGnMuqIwDgFusR337HCpYmhiwzm8ktqMjv2INKLMlhprbp6CTE/512fx512f',
      type: ProductType.CASE,
      stock: 500,
      isActive: true
    }
  ];

  const createdProducts: { id: number }[] = [];
  for (const product of products) {
    const created = await prisma.product.create({
      data: product
    });
    createdProducts.push({ id: created.id });
  }

  // Add items to user's cart
  console.log('Adding items to user cart...');
  await prisma.cartItem.create({
    data: {
      cartId: user.cart!.id,
      productId: createdProducts[0].id,
      quantity: 1
    }
  });

  await prisma.cartItem.create({
    data: {
      cartId: user.cart!.id,
      productId: createdProducts[2].id,
      quantity: 5
    }
  });

  console.log('Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
