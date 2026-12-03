package com.clarityjs.intellij

import com.intellij.openapi.application.PathManager
import com.intellij.openapi.diagnostic.logger
import org.jetbrains.plugins.textmate.api.TextMateBundleProvider
import java.nio.file.Files
import java.nio.file.Path
import java.nio.file.StandardCopyOption

/**
 * The grammar of .clarity files, given to the IDE's TextMate support. The IDE reads a bundle from a folder, and the
 * plugin's files are inside its jar: they are copied out once into the IDE's own system folder.
 */
class ClarityTextMateBundleProvider : TextMateBundleProvider {
  override fun getBundles(): List<TextMateBundleProvider.PluginBundle> {
    return try {
      val dir = Path.of(PathManager.getSystemPath(), "clarity-js", "textmate-$VERSION")
      for (name in FILES) {
        val target = dir.resolve(name)
        Files.createDirectories(target.parent)
        javaClass.getResourceAsStream("/textmate/clarity/$name").use { input ->
          if (input == null) error("the plugin has no $name")
          Files.copy(input, target, StandardCopyOption.REPLACE_EXISTING)
        }
      }
      listOf(TextMateBundleProvider.PluginBundle("Clarity", dir))
    } catch (e: Exception) {
      logger<ClarityTextMateBundleProvider>().warn("Clarity: the grammar could not be set out", e)
      emptyList()
    }
  }

  private companion object {
    const val VERSION = "1"
    val FILES = listOf("package.json", "language-configuration.json", "syntaxes/clarity.tmLanguage.json")
  }
}
