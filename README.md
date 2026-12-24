# flowers gayu

A 3D night garden for Gayathri S. The petals rise with the beat of the song and gather into her portrait. Mother Mary and Jesus come once to bless her, and Gayathri plays in the flowers in her chudidar.

**Live page:** https://r-balamurugan-26.github.io/flowers-gayu/

**The other version:** https://r-balamurugan-26.github.io/flowers-gayu-christmas/

## Open it on a computer

1. Click **Code**, then **Download ZIP**, and unzip it.
2. Open a terminal in that folder and run `python -m http.server 8080`.
3. Open `http://localhost:8080` in Chrome.

Opening `index.html` by double-click does not work, because browsers block 3D files loaded that way. The page needs internet for the three.js library.

## Change it

- **Version:** `data-version` at the top of `index.html` is `normal` or `christmas`.
- **Opening words and timing:** the first lines of `garden.js`.
- **Blessing and wish:** the first lines of `last-act.js`.
- **Song:** replace `song.mp3`. `beats.json` holds the beat of the current song.

## Music

`song.mp3` is "Aasamalli" by Saurav Srisan and Tanisha Gnanavel, used under a licence held by the site owner. It is not free to reuse.
