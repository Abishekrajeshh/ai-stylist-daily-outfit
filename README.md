# AI Stylist: Daily Outfit Planner

Daily outfit planner that builds looks from your own wardrobe using weather, occasion, and style rules.

**Live demo:** https://ai-stylist-daily-outfit.netlify.app/

## Why I built it

I built this because choosing an outfit every morning takes time. I already have clothes. I just need help combining them well.

This app uses my wardrobe, the weather, and my plan for the day to suggest one clean outfit. It does not replace a real stylist. It helps me decide faster.

## What it does

- Suggests one full outfit: top, bottom, shoes, an accessory, and a layer when it is cold
- Shows the outfit on a drawn man or woman, in the colors of your real clothes
- Uploads several clothing photos at once and reads the main color of each one
- Picks from your own clothes first. Samples only fill the gaps
- Explains why the outfit works in plain words
- Keeps a wardrobe with photos, colors, seasons and formality
- Plans Monday to Sunday, with a separate occasion and weather for each day
- Saves outfits you like, and suggests them less often after that
- Moves your wardrobe to another phone or computer as a file, with no server
- Remembers everything after a refresh, using the browser's localStorage
- Works on phone and desktop, in light and dark mode

## How to use it

1. Open the app. Sample clothes are already there, so you can try it right away.
2. On **Today**, set the day, occasion, temperature, rain and mood. Press **Pick my outfit**.
3. Press **Try another outfit** for a different look, or **Save this outfit** to keep it.
4. Press **Upload photos** and choose photos of your clothes. Say what each item is, then add them all. One item per photo works best.
5. On **Week**, set each day and press **Plan my week**.
6. On **Profile**, set your style, your fit, and the colors you like or avoid.

To run it on your computer, download the folder and open `index.html`. There is nothing to install.

## How the outfit logic works

Version 1 does not call an AI model. It is a set of rules in [`js/stylist.js`](js/stylist.js).

Every item gets a score for the day. The app combines the best few items for each part of the outfit, scores how the colors work together, and picks the highest total.

| Rule | What happens |
| --- | --- |
| Below 18°C | Adds a jacket or sweater |
| Rain | Leaves out white and cream shoes when another pair will do, and prefers darker bottoms |
| Office or interview | Prefers a formal shirt, trousers and smart shoes |
| Festival | Prefers traditional wear if you have it |
| Gym | Prefers sportswear |
| Weekend | Leans slightly more casual |
| Colors | Neutrals go with everything. Two bright colors that clash lose points |
| Saved outfits | Lose points, so they repeat less |
| Missing clothes | Says what is missing and still gives the best match |

The figure is an illustration, not a photo try-on. It uses the color of your item. If the photo is clear, it also uses a small patch of the real fabric.

Your fit choice changes the wearing tip. It does not change which clothes are picked.

The rules have tests. With Node 18 or newer, run:

```
node --test tests/*.test.js
```

## Privacy and API keys

Your clothes and photos stay in your browser. The app does not upload them. If you save a wardrobe file, it contains your clothes and photos, so share it only with people you trust. Your profile and saved outfits are not in the file.

There is a "Connect AI later" section, but nothing is connected yet. The app never asks for an API key. Keys must not be stored in public frontend code. A real AI connection needs a backend or a serverless function.

## Sample data

The starting wardrobe is made up. Each sample item has a "Sample" label. You can remove all of them with one button.

## What I learned

- Simple rules can go a long way when the choices are clear.
- Saying why an outfit was picked matters as much as the pick.
- Browser storage is small. Photos have to be shrunk before they are saved.
- An API key does not belong in frontend code.

## Built with

Plain HTML, CSS and JavaScript. No framework and no build step. The fonts are Bricolage Grotesque and Figtree, both under the SIL Open Font License.

## Links

- Portfolio: https://abishekrajesh.netlify.app/
- GitHub: https://github.com/Abishekrajeshh
