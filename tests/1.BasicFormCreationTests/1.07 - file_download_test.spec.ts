import type { Page } from '@playwright/test'
import { expect, test } from '~/tests/fixtures.js'
import { fileURLToPath } from 'node:url'
import { publishForm } from '~/tests/utils/publish.js'

import type { FormPage } from '~/pages/FormPage.js'
import type { SelectPageTypePage } from '~/pages/SelectPageTypePage.js'
import type { SelectQuestionTypePage } from '~/pages/SelectQuestionTypePage.js'
import { createAdminAccessToken } from '~/tests/utils/auth.js'

const uploadFixturePath = fileURLToPath(
  new URL('../../test-data/test_upload.txt', import.meta.url)
)

const designerBaseUrl = process.env.DESIGNER_BASE_URL
const submissionApiBaseUrl = process.env.SUBMISSION_API_BASE_URL
const submissionsEmailAddress = 'submissions@defra.gov.uk'

type SubmissionData = {
  data?: {
    files?: unknown
  } | null
}

type UploadAttemptResult = 'uploaded' | 'missing-file'

function extractDownloadUrlFromResponseHtml(html: string) {
  const match =
    /<meta[^>]+http-equiv=["']refresh["'][^>]+content=["'][^"']*url=([^"']+)["']/i.exec(
      html
    )

  return match?.[1]?.replaceAll('&amp;', '&').trim() ?? null
}

async function addWrittenAnswerPage(
  formPage: FormPage,
  selectPageTypePage: SelectPageTypePage,
  selectQuestionTypePage: SelectQuestionTypePage
) {
  await formPage.addNewPageButton.click()
  await selectPageTypePage.choosePageType('question')
  await selectQuestionTypePage.selectQuestionType('writtenAnswer')
  await selectQuestionTypePage.selectSubtype('shortAnswer')
  await selectQuestionTypePage.clickSaveAndContinue()
  await formPage.createWrittenAnswer('What is your name?', 'Your name')
}

async function addSupportingEvidencePage(
  formPage: FormPage,
  selectPageTypePage: SelectPageTypePage,
  selectQuestionTypePage: SelectQuestionTypePage
) {
  await formPage.clickBackToAddEditPages()
  await formPage.addNewPageButton.click()
  await selectPageTypePage.choosePageType('question')
  await selectQuestionTypePage.selectQuestionType('fileUpload')
  await selectQuestionTypePage.clickSaveAndContinue()
  await formPage.createFileUpload(
    'Upload supporting evidence',
    'Add a file that supports your application'
  )
}

async function turnReferenceNumberPageOn(formPage: FormPage) {
  // enable reference number
  await formPage.checkYourAnswersLink.click()
  await formPage.referenceNumberLink.click()
  await formPage.page
    .getByRole('checkbox', { name: 'Turn on the reference number' })
    .check()
  await formPage.page.getByRole('button', { name: 'Save changes' }).click()
}

async function setSupportingEvidenceFile(page: Page) {
  const fileInput = page.locator('form [name="file"]').first()
  await fileInput.evaluate(
    `element => element.style.setProperty('display', 'block')`
  )
  await fileInput.setInputFiles(uploadFixturePath)
  await expect
    .poll(
      async () =>
        fileInput.evaluate(
          (input) => (input as HTMLInputElement).files?.length ?? 0
        ),
      {
        timeout: 5_000,
        message: 'Expected file input to contain a selected file'
      }
    )
    .toBe(1)
  await fileInput.dispatchEvent('change')
}

async function waitForSupportingEvidenceUpload(
  page: Page
): Promise<UploadAttemptResult> {
  const uploaded = page.getByText('1 file uploaded', { exact: true })
  const missingFile = page.getByText('Error: Select a file', { exact: true })

  await expect(
    uploaded.or(missingFile).first(),
    'Expected supporting evidence upload to succeed or surface a validation error'
  ).toBeVisible({ timeout: 10_000 })

  return (await uploaded.isVisible()) ? 'uploaded' : 'missing-file'
}

async function uploadSupportingEvidence(page: Page) {
  await setSupportingEvidenceFile(page)

  let uploadResult = await waitForSupportingEvidenceUpload(page)

  if (uploadResult === 'missing-file') {
    await setSupportingEvidenceFile(page)
    uploadResult = await waitForSupportingEvidenceUpload(page)
  }

  expect(uploadResult).toBe('uploaded')
}

async function submitLiveForm(page: Page, liveFormUrl: string) {
  await page.goto(liveFormUrl)

  await page
    .getByRole('textbox', { name: /What is your name\?/i })
    .fill('Test User')
  await page.getByRole('button', { name: 'Continue' }).click()

  await uploadSupportingEvidence(page)
  await expect(page.getByText('Uploaded', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()

  await expect(
    page.getByRole('heading', { name: /Check your answers/i })
  ).toBeVisible()
  await expect(page.getByText(/Uploaded 1 file/i)).toBeVisible()

  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page).toHaveURL(/\/status(?:\/|\?|$)/)
  await expect(
    page.getByRole('heading', { name: /Form submitted/i })
  ).toBeVisible()

  // get confirmation number to verify submission succeeded
  const confirmationDiv = page.getByText(/Your reference number/i).first()
  await expect(confirmationDiv).toBeVisible()
  const confirmationText = await confirmationDiv.textContent()
  const match = /Your reference number\s*([A-Z0-9]{3}(?:-[A-Z0-9]{3}){2})/.exec(
    confirmationText ?? ''
  )

  const referenceNumber = match?.[1]
  expect(referenceNumber).toBeTruthy()

  if (!referenceNumber) {
    throw new Error('Expected form submission to include a reference number')
  }

  return referenceNumber
}

async function getSubmissionDataByReferenceNumber(referenceNumber: string) {
  const token = await createAdminAccessToken()
  if (!token) {
    throw new Error('Access token is required to request submission data')
  }
  let submissionData: SubmissionData | undefined
  if (!submissionApiBaseUrl) {
    throw new Error('SUBMISSION_API_BASE_URL environment variable is not set')
  }
  await expect
    .poll(
      async () => {
        const result = await requestSubmissionData(
          submissionApiBaseUrl,
          referenceNumber,
          token
        )
        if (result.status === 'success') {
          submissionData = result.data
        }

        return result.status
      },
      {
        intervals: [5_000],
        message: `Submission with reference number ${referenceNumber} was not found before timeout`,
        timeout: 60_000
      }
    )
    .toBe('success')

  return submissionData
}

async function requestSubmissionData(
  baseUrl: string,
  referenceNumber: string,
  token: string | undefined
) {
  if (!token) {
    throw new Error('Access token is required to request submission data')
  }
  const response = await fetch(
    `${baseUrl}/submission/${encodeURIComponent(referenceNumber)}`,
    {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  )

  const responseText = await response.text()

  if (response.status === 404) {
    return { status: 'not-found' as const }
  }

  if (!response.ok) {
    throw new Error(
      `Submission API request failed for ${baseUrl}: ${response.status} ${responseText}`
    )
  }

  return {
    data: JSON.parse(responseText) as SubmissionData,
    status: 'success' as const
  }
}

function getFirstFileIdFromSubmissionData(submissionData: unknown): string {
  const discoveredFileId = findFirstFileId(submissionData)

  expect(discoveredFileId).toBeTruthy()

  if (!discoveredFileId) {
    throw new Error('Expected submission data to include at least one fileId')
  }

  return discoveredFileId
}

function findFirstFileId(value: unknown): string | undefined {
  if (!value || typeof value !== 'object') {
    return undefined
  }

  if ('fileId' in value && typeof value.fileId === 'string') {
    return value.fileId
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const fileId = findFirstFileId(item)
      if (fileId) {
        return fileId
      }
    }

    return undefined
  }

  for (const key in value) {
    if (Object.hasOwn(value, key)) {
      const fileId = findFirstFileId((value as Record<string, unknown>)[key])
      if (fileId) {
        return fileId
      }
    }
  }

  return undefined
}

async function downloadFileFromDesigner(
  page: Page,
  fileId: string,
  emailAddress: string,
  _savedDownloadPath: string
) {
  await page.goto(`${designerBaseUrl}/file-download/${fileId}`, {
    waitUntil: 'domcontentloaded'
  })

  await expect(
    page.getByRole('heading', { name: 'You have a file to download' })
  ).toBeVisible()

  await page.getByRole('textbox', { name: 'Email address' }).fill(emailAddress)
  const downloadEventPromise = page.waitForEvent('download', {
    timeout: 30_000
  })
  const downloadPageResponsePromise = page.waitForResponse(
    (response) =>
      response.url().endsWith(`/file-download/${fileId}`) &&
      response.request().method() === 'POST',
    { timeout: 30_000 }
  )

  const [downloadArtifact, downloadPageResponse] = await Promise.all([
    downloadEventPromise,
    downloadPageResponsePromise,
    page.getByRole('button', { name: 'Download file' }).click({
      noWaitAfter: true
    })
  ])

  const downloadingHeading = page.getByRole('heading', {
    name: 'Your file is downloading'
  })
  const downloadPageHtml = await downloadPageResponse.text()
  const renderedDownloadUrl =
    extractDownloadUrlFromResponseHtml(downloadPageHtml)

  await downloadingHeading
    .waitFor({ state: 'visible', timeout: 5_000 })
    .catch(() => undefined)

  expect(renderedDownloadUrl).toBeTruthy()
  expect(downloadArtifact.suggestedFilename()).toBe('test_upload.txt')

  if (!renderedDownloadUrl) {
    throw new Error(
      'Expected file download page response to include a download URL'
    )
  }

  const downloadedFileResponse = await fetch(renderedDownloadUrl)
  const downloadedFileBuffer = Buffer.from(
    await downloadedFileResponse.arrayBuffer()
  )
  expect(downloadedFileResponse.ok).toBe(true)
  expect(downloadedFileBuffer.length).toBeGreaterThan(0)
}

test.use({ formNamePrefix: 'File upload test' })

test('1.7.1 - should create, publish and submit a form with supporting evidence and download the file', async ({
  page,
  browser,
  draftForm,
  formPage,
  selectPageTypePage,
  selectQuestionTypePage
}, testInfo) => {
  test.setTimeout(180_000)
  await expect(page).toHaveURL(draftForm.pagesUrl)

  await addWrittenAnswerPage(
    formPage,
    selectPageTypePage,
    selectQuestionTypePage
  )
  await addSupportingEvidencePage(
    formPage,
    selectPageTypePage,
    selectQuestionTypePage
  )
  // back to edit pages
  await formPage.clickBackToAddEditPages()

  // turn ref number on
  await turnReferenceNumberPageOn(formPage)

  const liveFormUrl = await publishForm(page, draftForm.slug)

  const referenceNumber = await submitLiveForm(page, liveFormUrl)

  const submissionData =
    await getSubmissionDataByReferenceNumber(referenceNumber)
  const fileId = getFirstFileIdFromSubmissionData(submissionData?.data?.files)
  const context = await browser.newContext()

  const newPage = await context.newPage()
  await downloadFileFromDesigner(
    newPage,
    fileId,
    submissionsEmailAddress,
    testInfo.outputPath(`downloaded-${fileId}.txt`)
  )
})
