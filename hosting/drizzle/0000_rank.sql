CREATE TABLE IF NOT EXISTS players(id INTEGER PRIMARY KEY,secret TEXT UNIQUE,name TEXT,school TEXT,avatar INTEGER,ride INTEGER,title TEXT,unlocks INTEGER DEFAULT 0);
--> statement-breakpoint
 CREATE TABLE IF NOT EXISTS runs(id INTEGER PRIMARY KEY,player INTEGER,week INTEGER,level INTEGER,time INTEGER,score INTEGER,best INTEGER,pairs INTEGER);
--> statement-breakpoint
 CREATE INDEX IF NOT EXISTS board ON runs(week,level,player);
--> statement-breakpoint
 CREATE TABLE IF NOT EXISTS tickets(token TEXT PRIMARY KEY,player INTEGER,week INTEGER,level INTEGER,started INTEGER);
