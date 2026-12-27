import { Config } from '@remotion/cli/config'

// High-quality frames for the master; the codec settings live in package.json's render script.
Config.setVideoImageFormat('png')
Config.setConcurrency(null)
