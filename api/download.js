import ytdl from '@distube/ytdl-core';

export default async function handler(req, res) {
  const { id, title } = req.query;

  if (!id) {
    return res.status(400).send('Video ID missing');
  }

  try {
    const cleanTitle = (title || 'Santhali_MP3_Song')
      .replace(/[^a-zA-Z0-9\s\-_]/g, '')
      .trim()
      .replace(/\s+/g, '_') + '.mp3';

    res.setHeader('Content-Disposition', `attachment; filename="${cleanTitle}"`);
    res.setHeader('Content-Type', 'audio/mpeg');

    const stream = ytdl(`https://youtube.com{id}`, {
      filter: 'audioonly',
      quality: 'highestaudio'
    });

    stream.pipe(res);
  } catch (err) {
    res.status(500).send('Download Error: ' + err.message);
  }
}
