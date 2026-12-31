import test from 'node:test'
import assert from 'node:assert/strict'
import { youthPhotoDocumentSchema, youthPhotoDiscardSchema, youthPhotoUploadRequestSchema } from '../shared/submissions.js'

const photo = {
  originalFilename: 'portrait.jpg',
  mimeType: 'image/jpeg',
  sizeBytes: 1024 * 1024,
  storagePath: 'pending/00000000-0000-4000-8000-000000000001/00000000-0000-4000-8000-000000000002.jpg',
}

test('youth photos accept bounded original image formats at temporary private paths', () => {
  assert.equal(youthPhotoDocumentSchema.safeParse(photo).success, true)
  assert.equal(youthPhotoDocumentSchema.safeParse({ ...photo, sizeBytes: photo.sizeBytes + 1 }).success, false)
  assert.equal(youthPhotoDocumentSchema.safeParse({ ...photo, mimeType: 'image/png', storagePath: photo.storagePath.replace('.jpg', '.png') }).success, true)
  assert.equal(youthPhotoDocumentSchema.safeParse({ ...photo, mimeType: 'image/svg+xml' }).success, false)
  assert.equal(youthPhotoDiscardSchema.safeParse({ storagePath: photo.storagePath.replace('pending/', 'youth/') }).success, false)
  const { storagePath: _path, ...document } = photo
  assert.equal(youthPhotoUploadRequestSchema.safeParse({ document, website: '' }).success, true)
})
