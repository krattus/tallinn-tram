import {sqliteTable,integer,text,index} from 'drizzle-orm/sqlite-core'
export const runs=sqliteTable('runs',{id:text('id').primaryKey(),board:text('board').notNull(),name:text('name').notNull(),score:integer('score').notNull(),seconds:integer('seconds').notNull()},t=>[index('standings').on(t.board,t.score)])
