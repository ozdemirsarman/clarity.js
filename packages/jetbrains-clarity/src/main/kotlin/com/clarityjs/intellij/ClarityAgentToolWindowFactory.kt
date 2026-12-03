package com.clarityjs.intellij

import com.intellij.execution.configurations.GeneralCommandLine
import com.intellij.execution.process.OSProcessHandler
import com.intellij.execution.process.ProcessEvent
import com.intellij.execution.process.ProcessListener
import com.intellij.ide.impl.isTrusted
import com.intellij.openapi.application.ApplicationManager
import com.intellij.openapi.project.DumbAware
import com.intellij.openapi.project.Project
import com.intellij.openapi.util.Disposer
import com.intellij.openapi.util.Key
import com.intellij.openapi.util.SystemInfo
import com.intellij.openapi.wm.ToolWindow
import com.intellij.openapi.wm.ToolWindowFactory
import com.intellij.ui.components.JBLabel
import com.intellij.ui.components.JBPanel
import com.intellij.ui.content.ContentFactory
import com.intellij.ui.jcef.JBCefApp
import com.intellij.ui.jcef.JBCefBrowser
import java.awt.BorderLayout
import javax.swing.SwingConstants

/**
 * Clarity Agent in a tool window. The window is the agent's own page: the plugin starts `npx clarity agent app
 * --no-open` in the project (a server on this computer alone, with a token for that run), reads the address it
 * prints, and shows it in the IDE's browser. It is started only in a project the person trusts: the agent changes
 * files and runs commands.
 */
class ClarityAgentToolWindowFactory : ToolWindowFactory, DumbAware {
  override fun createToolWindowContent(project: Project, toolWindow: ToolWindow) {
    val panel = JBPanel<JBPanel<*>>(BorderLayout())
    val note = JBLabel("", SwingConstants.CENTER)
    panel.add(note, BorderLayout.CENTER)
    toolWindow.contentManager.addContent(ContentFactory.getInstance().createContent(panel, "", false))

    val dir = project.basePath
    if (dir == null) { note.text = "Open a project first: the agent works in a project."; return }
    if (!project.isTrusted()) { note.text = html("This project is not trusted. The agent changes files and runs commands, so it works only in a project you trust."); return }
    if (!JBCefApp.isSupported()) { note.text = html("This IDE has no built-in browser (JCEF). Run <code>npx clarity agent app</code> in a terminal instead."); return }

    note.text = "Starting Clarity Agent…"
    val command = GeneralCommandLine(if (SystemInfo.isWindows) "npx.cmd" else "npx", "clarity", "agent", "app", "--no-open")
      .withWorkDirectory(dir)
      .withParentEnvironmentType(GeneralCommandLine.ParentEnvironmentType.CONSOLE)
      .withRedirectErrorStream(true)
    val handler = try { OSProcessHandler(command) } catch (e: Exception) {
      note.text = html("Node.js was not found (${e.message}). Install it, then: <code>npm i -D @clarity-js/agent</code>"); return
    }
    val said = StringBuilder()
    var shown = false
    handler.addProcessListener(object : ProcessListener {
      override fun onTextAvailable(event: ProcessEvent, outputType: Key<*>) {
        if (shown) return
        said.append(event.text)
        val url = ADDRESS.find(said)?.value ?: return
        shown = true
        ApplicationManager.getApplication().invokeLater {
          if (project.isDisposed) return@invokeLater
          val browser = JBCefBrowser(url)
          Disposer.register(toolWindow.disposable, browser)
          panel.remove(note)
          panel.add(browser.component, BorderLayout.CENTER)
          panel.revalidate()
        }
      }

      override fun processTerminated(event: ProcessEvent) {
        if (shown) return
        ApplicationManager.getApplication().invokeLater {
          note.text = html("Clarity Agent did not start. In this project: <code>npm i -D @clarity-js/agent</code><br><br>" + said.toString().trim().takeLast(300).replace("<", "&lt;"))
        }
      }
    })
    Disposer.register(toolWindow.disposable) { handler.destroyProcess() }
    handler.startNotify()
  }

  private fun html(text: String) = "<html><div style='text-align:center; padding:12px'>$text</div></html>"

  private companion object {
    // the address the agent prints: this computer, a port, and the run's token
    val ADDRESS = Regex("""http://127\.0\.0\.1:\d+/\?t=[\w-]+""")
  }
}
