// ============================================
// ShipSafe — GitHub API Helper
// ============================================

export interface GitHubRepo {
  id: number;
  full_name: string;
  name: string;
  default_branch: string;
  language: string | null;
  private: boolean;
  html_url: string;
  pushed_at: string;
  description: string | null;
}

/**
 * List user's GitHub repositories
 */
export async function listUserRepos(accessToken: string): Promise<GitHubRepo[]> {
  const repos: GitHubRepo[] = [];
  let page = 1;

  while (page <= 5) {
    const response = await fetch(
      `https://api.github.com/user/repos?per_page=100&page=${page}&sort=pushed&direction=desc`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: "application/vnd.github.v3+json",
        },
      }
    );

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      console.error("GitHub API error:", response.status, err);
      break;
    }
    const data = await response.json();
    if (data.length === 0) break;

    repos.push(...data);
    page++;
  }

  return repos;
}

/**
 * Clone a repo using shallow clone (saves bandwidth)
 */
export async function cloneRepo(
  fullName: string,
  accessToken: string,
  targetPath: string
): Promise<void> {
  const git = require("isomorphic-git");
  const http = require("isomorphic-git/http/node");
  const fs = require("fs");

  await git.clone({
    fs,
    http,
    dir: targetPath,
    url: `https://github.com/${fullName}.git`,
    depth: 1,
    singleBranch: true,
    onAuth: () => ({ username: accessToken }),
  });
}

/**
 * Create a Pull Request with fixes
 */
export async function createPullRequest(
  fullName: string,
  accessToken: string,
  branch: string,
  title: string,
  body: string,
  baseBranch: string = "main"
): Promise<{ url: string; number: number }> {
  const response = await fetch(`https://api.github.com/repos/${fullName}/pulls`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/vnd.github.v3+json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      title,
      body,
      head: branch,
      base: baseBranch,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`GitHub PR creation failed: ${error}`);
  }

  const pr = await response.json();
  return { url: pr.html_url, number: pr.number };
}

/**
 * Create/update a file on a branch via GitHub API
 */
export async function createOrUpdateFile(
  fullName: string,
  accessToken: string,
  filePath: string,
  content: string,
  message: string,
  branch: string,
  existingSha?: string
): Promise<void> {
  const body: Record<string, any> = {
    message,
    content: Buffer.from(content).toString("base64"),
    branch,
  };

  if (existingSha) body.sha = existingSha;

  const response = await fetch(
    `https://api.github.com/repos/${fullName}/contents/${filePath}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/vnd.github.v3+json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to update ${filePath}: ${error}`);
  }
}

/**
 * Create a new branch from the default branch
 */
export async function createBranch(
  fullName: string,
  accessToken: string,
  branchName: string,
  baseBranch: string = "main"
): Promise<void> {
  // Get the SHA of the base branch
  const refResponse = await fetch(
    `https://api.github.com/repos/${fullName}/git/refs/heads/${baseBranch}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/vnd.github.v3+json",
      },
    }
  );

  if (!refResponse.ok) throw new Error("Failed to get base branch ref");
  const refData = await refResponse.json();
  const sha = refData.object.sha;

  // Create new branch
  const createResponse = await fetch(
    `https://api.github.com/repos/${fullName}/git/refs`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/vnd.github.v3+json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ref: `refs/heads/${branchName}`,
        sha,
      }),
    }
  );

  if (!createResponse.ok) {
    const error = await createResponse.text();
    throw new Error(`Failed to create branch: ${error}`);
  }
}
