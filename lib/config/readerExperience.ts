/** Server-only rollout; explicit disable wins. Production requires opt-in. */
export function isReaderStagingPreview(env:Readonly<Record<string,string|undefined>>=process.env):boolean {
 return env.VERCEL_ENV === "preview" && env.VERCEL_GIT_COMMIT_REF === "codex/reader-staging-20261222";
}
export function isReaderExperienceEnabled(env:Readonly<Record<string,string|undefined>>=process.env):boolean {
 if(env.READER_EXPERIENCE_ENABLED === "false")return false;
 return env.READER_EXPERIENCE_ENABLED === "true" || isReaderStagingPreview(env);
}
