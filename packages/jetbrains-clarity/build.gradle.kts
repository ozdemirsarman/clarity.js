// Clarity.js for JetBrains IDEs (IntelliJ IDEA, WebStorm, PhpStorm, PyCharm, GoLand, Rider …).
//   gradle buildPlugin      → build/distributions/clarity-jetbrains-<version>.zip (Settings → Plugins → ⚙ → Install Plugin from Disk…)
// The grammar is the VS Code extension's own, copied in when the plugin is built: one grammar for every editor.
plugins {
  id("org.jetbrains.kotlin.jvm") version "2.1.21"
  id("org.jetbrains.intellij.platform") version "2.10.5"
}

group = "com.clarityjs"
version = "0.1.0"

repositories {
  mavenCentral()
  intellijPlatform { defaultRepositories() }
}

dependencies {
  intellijPlatform {
    intellijIdeaCommunity("2024.3.5")
    bundledPlugin("org.jetbrains.plugins.textmate")
  }
}

kotlin { jvmToolchain(21) }

intellijPlatform {
  buildSearchableOptions = false
  instrumentCode = false
  pluginConfiguration {
    ideaVersion {
      sinceBuild = "243"
      untilBuild = provider { null }
    }
  }
}

// the grammar, the language's brackets and comments, and the manifest that names them: from packages/vscode-clarity
tasks.processResources {
  from("../vscode-clarity") {
    include("package.json", "language-configuration.json", "syntaxes/**")
    into("textmate/clarity")
  }
}
