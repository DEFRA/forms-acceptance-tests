import type { FormPage } from '~/pages/FormPage.js'
import type { SelectPageTypePage } from '~/pages/SelectPageTypePage.js'
import type { SelectQuestionTypePage } from '~/pages/SelectQuestionTypePage.js'

export async function addWrittenQuestionPage(
  formPage: FormPage,
  selectPageTypePage: SelectPageTypePage,
  selectQuestionTypePage: SelectQuestionTypePage,
  questionText: string,
  shortDescription: string
) {
  await formPage.addNewPageButton.click()
  await selectPageTypePage.choosePageType('question')
  await selectQuestionTypePage.selectQuestionType('writtenAnswer')
  await selectQuestionTypePage.selectSubtype('shortAnswer')
  await selectQuestionTypePage.clickSaveAndContinue()
  await formPage.createWrittenAnswer(questionText, shortDescription)
  await formPage.clickBackToAddEditPages()
}
