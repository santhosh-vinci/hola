---
title: My photos get here by themselves
date: 2026-12-23
link: How these get here
near: gallery
---

I wanted to add a picture to this site the way I add one to an album: drop it in a folder and forget about it. No uploading twice, no editing code to add a photo of a dog.

So the gallery is a folder in my Google Drive. It has one folder inside for paintings and one for photos, and each becomes a section here. The file name becomes the title.

## The problem

This site has no server. It is a handful of files on GitHub Pages, and anything a page can read, a visitor can read too. If the page itself opened my Drive, it would have to carry the key to my Drive.

Making the folder public would have worked, but then the originals are public too, at full size, with the place each photo was taken written inside the file.

## The fix

The page never talks to Drive. Once an hour, a job on GitHub does:

```
Drive folder  →  GitHub job, hourly  →  small clean copies  →  this page
(private)        (reads, never writes)   (no location data)
```

It lists the folders, makes two smaller copies of every picture, leaves out all the hidden data, gives each file a meaningless name, and publishes the result. The whole gallery is rebuilt each time, so deleting a picture from Drive removes it here on the next run.

## The key I could not download

The usual way to let a job read Drive is a key file. A policy on my Google account would not let me download one, which turned out to be good advice.

There is a way without a key. When the job runs, GitHub signs a short note saying which repository it is running for. Google checks the signature, checks that the repository is mine, and hands back access that lasts an hour. There is nothing to store, so there is nothing to leak.

```js
// What Google is told to trust: this one repository, by its number.
"assertion.repository_id == '1508728026'"
```

The job signs in as a robot account that can see exactly one folder, because one folder is all I shared with it.

## The little calendar

Under the pictures is a grid with a square for each day. The job asks when each picture was made, in this order:

1. The date the camera wrote in the file.
2. A date in the file name, which most phones add.
3. The oldest date Drive has for the file.

Only the day is kept.

## Videos too

The same folders take videos. The job turns each one into a smaller MP4 that every browser can play, without the location, and keeps the result so it only does the work once. On the wall a few seconds play silently; open one for the rest, with sound. Anything past three minutes is cut.

## What I would tell you before you copy this

- It is not instant. A new picture can take an hour, or longer when GitHub is busy.
- Private folder, public copies. Anything I put in there is meant to be seen.
- Name your files. `IMG_2041` is not a title, so the site leaves it blank.

I built this with Claude, one stubborn error message at a time. The [script is here](https://github.com/santhosh-vinci/hola/blob/HEAD/scripts/drive.mjs) if you want to read it.
