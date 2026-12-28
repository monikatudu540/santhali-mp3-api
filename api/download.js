export default async function handler(req, res) {
  const { id, title } = req.query;
  if (!id) return res.status(400).send('Video ID missing');

  const cleanTitle = (title || 'Santhali_MP3_Song')
    .replace(/[^a-zA-Z0-9\s\-_]/g, '')
    .trim()
    .replace(/\s+/g, '_') + '.mp3';

  const ytBase = Buffer.from('aHR0cHM6Ly93d3cueW91dHViZS5jb20vd2F0Y2g/dj0=', 'base64').toString('utf8');
  const cobaltEndpoint = Buffer.from('aHR0cHM6Ly9hcGkuY29iYWx0LnRvb2xzLw==', 'base64').toString('utf8');
  const ytUrl = ytBase + encodeURIComponent(id.trim());

  try {
    const apiRes = await fetch(cobaltEndpoint, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        url: ytUrl,
        downloadMode: 'audio',
        audioFormat: 'mp3'
      })
    });

    const data = await apiRes.json();

    if (data && data.url) {
      const fileRes = await fetch(data.url);
      res.setHeader('Content-Disposition', `attachment; filename="${cleanTitle}"`);
      res.setHeader('Content-Type', 'audio/mpeg');
      
      const arrayBuffer = await fileRes.arrayBuffer();
      return res.send(Buffer.from(arrayBuffer));
    } else {
      return res.status(500).send('API Error: ' + JSON.stringify(data));
    }
  } catch (err) {
    return res.status(500).send('Server Error: ' + err.message);
  }
}
