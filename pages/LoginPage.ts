import { Page, Locator } from '@playwright/test'

export class LoginPage {
  readonly page: Page
  readonly emailInput: Locator
  readonly passwordInput: Locator
  readonly signInButton: Locator
  readonly userProfileLink: Locator

  constructor(page: Page, displayName: string) {
    this.page = page

    this.emailInput = page.getByRole('textbox', { name: 'Username' })
    this.passwordInput = page.getByRole('textbox', { name: 'Password' })
    this.signInButton = page.getByRole('button', { name: 'Login' })

    this.userProfileLink = page.getByRole('link', {
      name: displayName,
      exact: true
    })
  }

  async login(email: string, password: string) {
    await this.emailInput.fill(email)
    await this.passwordInput.fill(password)
    await this.signInButton.click()
  }

  async verifyUserLoggedIn() {
    await this.userProfileLink.waitFor({ state: 'visible' })
  }
}
