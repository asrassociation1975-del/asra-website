/* Sign in, Member Collaboration Forum and the Board Desk connect to this Supabase project. The publishable key is meant to be public; the database rules (row level security) protect the data. */
window.ASRA_SUPABASE = { url: 'https://scfroanctchcjxxwoctg.supabase.co', anonKey: 'sb_publishable_aHwC7E5uyerjgZK54SZ5KA_JWjiz8YY' };
/* Board invite and reset links finish on the Board Desk page, where the password is chosen. Member links finish on the sign in page. */
(function(){try{var h=location.hash||'';if(/type=(invite|recovery)/.test(h)&&location.pathname.indexOf('/board-desk')!==0&&location.pathname.indexOf('/signin')!==0){location.replace('/board-desk/'+h);}}catch(e){}})();
