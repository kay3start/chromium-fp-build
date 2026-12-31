import { DefaultArtifactClient } from '@actions/artifact';

// Runs in a separate process so file handles leaked by failed download retries
// in @actions/artifact are released before the downloaded archive is extracted.
async function run() {
    const [artifactName, path] = process.argv.slice(2);
    const artifact = new DefaultArtifactClient();
    const [repositoryOwner, repositoryName] = process.env.GITHUB_REPOSITORY.split('/');
    // the tree an earlier run saved, for the first stage of a resumed build
    const options = process.env.RESUME_RUN ? {findBy: {token: process.env.RESUME_TOKEN,
        workflowRunId: Number(process.env.RESUME_RUN), repositoryOwner, repositoryName}} : {};
    const artifactInfo = await artifact.getArtifact(artifactName, options);
    await artifact.downloadArtifact(artifactInfo.artifact.id, {path, ...options});
}

run().catch(err => {
    console.error(err);
    process.exit(1);
});
