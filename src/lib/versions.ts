import type { ProjectCardType } from '@/types'

/**
 * Adds the version of each Mac app. The tests of an app write it to its "badges" branch,
 * so a new release shows up here within the hour. Without an answer the card has no version.
 */
export async function withVersions(projects: ProjectCardType[]): Promise<ProjectCardType[]> {
  return Promise.all(projects.map(async (project) => {
    if (project.group !== 'mac' || !project.githubLink) return project
    try {
      const url = `${project.githubLink.replace('github.com', 'raw.githubusercontent.com')}/badges/badges.json`
      const response = await fetch(url, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(5000) })
      const { version } = response.ok ? await response.json() : {}
      return typeof version === 'string' && /^\d+(\.\d+)+$/.test(version) ? { ...project, version } : project
    } catch {
      return project
    }
  }))
}
