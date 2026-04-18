import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';


export const userTable = sqliteTable('user_table', {
  id: text('id').primaryKey(), // The direct random UUID (Crypto.randomUUID())
  name: text('name').notNull(),
  email: text('email').notNull(),
});

export const peers = sqliteTable('peers', {
  id: text('id').primaryKey(), // Their direct UUID received via handshake
  endpointId: text('endpoint_id'), // The temporary Nearby Connections ID
  name: text('name').notNull(),
  email: text('email').notNull(),
  avatarColor: text('avatar_color').notNull(), // Persisted color based on name
  isConnected: integer('is_connected', { mode: 'boolean' }).default(false),
  lastSeen: integer('last_seen'), // Timestamp of last interaction
});

export const messages = sqliteTable('messages', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  peerId: text('peer_id').references(() => peers.id).notNull(), // Foreign key to Peer UUID
  content: text('content').notNull(),
  isMe: integer('is_me', { mode: 'boolean' }).notNull(), // True if sent by you
  timestamp: integer('timestamp').notNull(),
});