export function generateUniqueUser(vuId, iterId) {
  const uniqueSuffix = `${Date.now()}_${vuId}_${iterId}_${Math.floor(Math.random() * 10000)}`;
  return {
    name: `Cliente Teste ${uniqueSuffix}`,
    email: `cliente.${uniqueSuffix}@ecommerce.local`,
    password: 'Senha@123456',
  };
}