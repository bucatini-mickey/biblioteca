package io.github.bucatinimickey.biblioteca

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.graphics.Color
import android.view.View
import android.widget.RemoteViews
import java.time.OffsetDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter

/** Redraw every widget on the home screen, after the Library has said something new. */
object Widgets {
    fun refresh(ctx: Context) {
        val m = AppWidgetManager.getInstance(ctx)
        for (c in listOf(LibraryWidget::class.java, DispatchWidget::class.java, HoursWidget::class.java, RosettaWidget::class.java, LarderWidget::class.java, ReelWidget::class.java)) {
            val ids = m.getAppWidgetIds(ComponentName(ctx, c))
            if (ids.isNotEmpty()) (c.getDeclaredConstructor().newInstance() as AppWidgetProvider).onUpdate(ctx, m, ids)
        }
    }

    fun color(hex: String?, or: Int): Int = try { if (hex == null) or else Color.parseColor(hex) } catch (e: Exception) { or }

    /** "as of 10:32", in this phone's time. */
    fun asOf(at: String): String = try {
        "as of " + OffsetDateTime.parse(at).atZoneSameInstant(ZoneId.systemDefault()).format(DateTimeFormatter.ofPattern("HH:mm"))
    } catch (e: Exception) { "" }

    fun tap(ctx: Context, book: String): PendingIntent =
        PendingIntent.getActivity(ctx, book.hashCode(), MainActivity.open(ctx, book), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

    const val INK = 0xFF2A2620.toInt()
    const val DIM = 0xFF6A6254.toInt()
}

/** One book on the home screen: its name in its colour, the big number and what it counts, a line, a short list. */
open class BookWidget(private val book: String, private val name: String) : AppWidgetProvider() {
    override fun onUpdate(ctx: Context, m: AppWidgetManager, ids: IntArray) {
        val read = Glances.read(ctx)
        val g = read?.second?.get(book)
        val v = RemoteViews(ctx.packageName, R.layout.widget_book)
        val ink = Widgets.color(g?.ink, Widgets.INK)
        v.setTextViewText(R.id.title, g?.title ?: name)
        v.setTextColor(R.id.title, ink)
        v.setInt(R.id.dot, "setColorFilter", Widgets.color(g?.cloth, ink))
        if (g == null) {
            v.setTextViewText(R.id.n, "")
            v.setTextViewText(R.id.label, "")
            v.setTextViewText(R.id.line, if (read == null) "Open the Library once to fill this in." else "Nothing here yet.")
            for (r in ROWS) v.setViewVisibility(r, View.GONE)
        } else {
            v.setTextViewText(R.id.n, g.n)
            v.setTextColor(R.id.n, if (g.hot) ink else Widgets.INK)
            v.setTextViewText(R.id.label, g.label)
            v.setTextViewText(R.id.line, g.line)
            ROWS.forEachIndexed { i, r ->
                if (i < g.list.size) { v.setTextViewText(r, "· " + g.list[i]); v.setViewVisibility(r, View.VISIBLE) } else v.setViewVisibility(r, View.GONE)
            }
        }
        v.setTextViewText(R.id.at, read?.first?.let { Widgets.asOf(it) } ?: "")
        v.setOnClickPendingIntent(R.id.root, Widgets.tap(ctx, book))
        for (id in ids) m.updateAppWidget(id, v)
    }

    companion object { val ROWS = intArrayOf(R.id.row0, R.id.row1, R.id.row2) }
}

class DispatchWidget : BookWidget("dispatch", "Dispatch")
class HoursWidget : BookWidget("hours", "Horarium")
class RosettaWidget : BookWidget("rosetta", "Rosetta")
class LarderWidget : BookWidget("larder", "Cellarium")
class ReelWidget : BookWidget("reel", "Reel Ledger")

/** Every book on one widget, a row each; a tap on a row opens that book. */
class LibraryWidget : AppWidgetProvider() {
    override fun onUpdate(ctx: Context, m: AppWidgetManager, ids: IntArray) {
        val read = Glances.read(ctx)
        val books = read?.second?.values?.toList() ?: emptyList()
        val v = RemoteViews(ctx.packageName, R.layout.widget_library)
        v.setTextViewText(R.id.at, read?.first?.let { Widgets.asOf(it) } ?: "Open the Library once to fill this in.")
        v.setOnClickPendingIntent(R.id.root, Widgets.tap(ctx, "shelf"))
        for (i in 0 until 5) {
            val row = ROW[i]
            val g = books.getOrNull(i)
            if (g == null) { v.setViewVisibility(row[0], View.GONE); continue }
            val ink = Widgets.color(g.ink, Widgets.INK)
            v.setViewVisibility(row[0], View.VISIBLE)
            v.setInt(row[1], "setColorFilter", Widgets.color(g.cloth, ink))
            v.setTextViewText(row[2], g.title)
            v.setTextViewText(row[3], "${g.n} ${g.label}")
            v.setTextColor(row[3], if (g.hot) ink else Widgets.INK)
            v.setTextViewText(row[4], g.line)
            v.setOnClickPendingIntent(row[0], Widgets.tap(ctx, g.id))
        }
        for (id in ids) m.updateAppWidget(id, v)
    }

    companion object {
        val ROW = arrayOf(
            intArrayOf(R.id.r0, R.id.r0dot, R.id.r0title, R.id.r0n, R.id.r0line),
            intArrayOf(R.id.r1, R.id.r1dot, R.id.r1title, R.id.r1n, R.id.r1line),
            intArrayOf(R.id.r2, R.id.r2dot, R.id.r2title, R.id.r2n, R.id.r2line),
            intArrayOf(R.id.r3, R.id.r3dot, R.id.r3title, R.id.r3n, R.id.r3line),
            intArrayOf(R.id.r4, R.id.r4dot, R.id.r4title, R.id.r4n, R.id.r4line)
        )
    }
}
