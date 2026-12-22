/* eslint-disable no-undef */
const express = require('express')
const path = require('path')
const fs = require('fs')
const cors = require('cors')

const app = express()
app.use(cors()) 

const port = process.env.PORT || 3001
const host = process.env.HOST || '0.0.0.0'

// Match the production blog policy before Express redirects static directories.
app.get(['/blog', '/blog/'], (req, res) => {
  if (req.path.endsWith('/')) return res.redirect(301, '/blog')
  res.set('Cache-Control', 'no-cache')
  res.sendFile(path.join(__dirname, 'dist/blog/index.html'))
})
app.get('/blog/articles/:slug', (req, res) => {
  if (!/^[a-z0-9-]+$/.test(req.params.slug)) return res.sendStatus(404)
  if (req.path.endsWith('/')) {
    const file = path.join(__dirname, 'dist/blog/articles', req.params.slug, 'index.html')
    return fs.stat(file, (err, info) => {
      if (err || !info.isFile()) return res.sendStatus(404)
      res.redirect(301, `/blog/articles/${req.params.slug}`)
    })
  }
  res.set('Cache-Control', 'no-cache')
  res.sendFile(path.join(__dirname, 'dist/blog/articles', req.params.slug, 'index.html'), err => {
    if (err && !res.headersSent) res.sendStatus(err.statusCode === 404 ? 404 : 500)
  })
})
app.use('/blog', (_req, res) => res.sendStatus(404))
app.use('/blog-assets', express.static(path.join(__dirname, 'dist/blog-assets'), { maxAge: '1h' }), (_req, res) => res.sendStatus(404))

app.get(['/', '/landing', '/para-casa', '/para-negocio', '/choose-plan'], (req, res, next) => {
  const page = req.path.replace(/^\/|\/$/g, '') || 'home'
  res.sendFile(path.join(__dirname, 'dist', `${page}.html`), err => {
    if (err && !res.headersSent) next()
  })
})

// Serve static files from the 'dist' directory
app.use(express.static(path.join(__dirname, 'dist')))

// Catch all routes and redirect to the index file
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'))
})

// Start the server
app.listen(port, host, () => {
  console.log(`Server is running on http://${host}:${port}`)
})
