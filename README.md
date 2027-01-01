# Bookish

A reading bingo card for iPhone: 25 prompts, 25 books, no excuses. Swipe left for the Book Calendar, which shows what was read on each day. Open it in Safari, then Share > Add to Home Screen.

Plain HTML, CSS and JavaScript with no build step. Books are saved on the phone, and backed up to Supabase for readers who sign in. `database/schema.sql` sets up the table and its access rules, and `database/admin.sql` adds the owner's dashboard (`admin.html`) and Reader Care messages (`care.js`).

## Releases

Installed copies update themselves. For that to work, change the cache name in `sw.js` (`bookish-v13`, `bookish-v14`, ...) in every release, and add any new file to its `SHELL` list. First-time visitors on a phone see the install steps in `install.js`.
