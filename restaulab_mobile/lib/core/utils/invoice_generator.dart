import 'dart:typed_data';
import 'package:flutter/material.dart' show debugPrint;
import 'package:intl/intl.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';

import '../../features/orders/data/models/order_model.dart';

class InvoiceGenerator {
  /// Generates the PDF and opens the native Share/Print dialog
  static Future<void> downloadAndShareInvoice(Order order) async {
    try {
      final pdfBytes = await generateInvoice(order);
      await Printing.sharePdf(
        bytes: pdfBytes,
        filename: 'Food4Campus_Invoice_${order.id}.pdf',
      );
    } catch (e) {
      debugPrint('Error generating invoice: $e');
      rethrow;
    }
  }

  /// Generates the PDF byte array for the order
  static Future<Uint8List> generateInvoice(Order order) async {
    final pdf = pw.Document();
    final pageTheme = await _buildPageTheme();

    final dateFormat = DateFormat('MMM dd, yyyy - HH:mm');
    final currencyFormat = NumberFormat.currency(symbol: '₹', decimalDigits: 2);

    pdf.addPage(
      pw.MultiPage(
        theme: pageTheme,
        pageFormat: PdfPageFormat.a4,
        margin: const pw.EdgeInsets.all(32),
        build: (context) {
          return [
            _buildHeader(order),
            pw.SizedBox(height: 20),
            _buildOrderInfo(order, dateFormat),
            pw.SizedBox(height: 20),
            _buildItemsTable(order, currencyFormat),
            pw.SizedBox(height: 20),
            _buildTotals(order, currencyFormat),
            pw.SizedBox(height: 40),
            _buildFooter(),
          ];
        },
      ),
    );

    return pdf.save();
  }

  static Future<pw.ThemeData?> _buildPageTheme() async {
    try {
      final regular = await PdfGoogleFonts.notoSansRegular();
      final bold = await PdfGoogleFonts.notoSansBold();
      return pw.ThemeData.withFont(base: regular, bold: bold);
    } catch (e) {
      debugPrint('Could not load invoice Unicode font: $e');
      return null;
    }
  }

  static pw.Widget _buildHeader(Order order) {
    return pw.Column(
      crossAxisAlignment: pw.CrossAxisAlignment.start,
      children: [
        pw.Text(
          'INVOICE',
          style: pw.TextStyle(
            fontSize: 24,
            fontWeight: pw.FontWeight.bold,
            color: PdfColors.orange700,
          ),
        ),
        pw.SizedBox(height: 4),
        pw.Text(
          'Food4Campus Food Delivery',
          style: pw.TextStyle(fontSize: 16, fontWeight: pw.FontWeight.bold),
        ),
        pw.Text('support@dharfar.com'),
      ],
    );
  }

  static pw.Widget _buildOrderInfo(Order order, DateFormat dateFormat) {
    return pw.Row(
      crossAxisAlignment: pw.CrossAxisAlignment.start,
      mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
      children: [
        pw.Column(
          crossAxisAlignment: pw.CrossAxisAlignment.start,
          children: [
            pw.Text(
              'Restaurant:',
              style: pw.TextStyle(fontWeight: pw.FontWeight.bold),
            ),
            pw.Text(order.restaurantName),
          ],
        ),
        pw.Column(
          crossAxisAlignment: pw.CrossAxisAlignment.end,
          children: [
            pw.Text(
              'Order ID: ${order.id}',
              style: pw.TextStyle(fontWeight: pw.FontWeight.bold),
            ),
            pw.Text('Date: ${dateFormat.format(order.createdAt)}'),
            pw.Text(
              'Status: ${order.statusLabel}',
              style: pw.TextStyle(color: PdfColors.grey700),
            ),
          ],
        ),
      ],
    );
  }

  static pw.Widget _buildItemsTable(Order order, NumberFormat currencyFormat) {
    return pw.TableHelper.fromTextArray(
      context: null,
      headers: ['Item', 'Qty', 'Unit Price', 'Total'],
      data: order.items.map((item) {
        return [
          item.name,
          item.quantity.toString(),
          currencyFormat.format(item.price),
          currencyFormat.format(item.total),
        ];
      }).toList(),
      headerStyle: pw.TextStyle(
        fontWeight: pw.FontWeight.bold,
        color: PdfColors.white,
      ),
      headerDecoration: const pw.BoxDecoration(color: PdfColors.orange700),
      rowDecoration: const pw.BoxDecoration(
        border: pw.Border(bottom: pw.BorderSide(color: PdfColors.grey300)),
      ),
      cellAlignment: pw.Alignment.centerRight,
      cellAlignments: {0: pw.Alignment.centerLeft},
    );
  }

  static pw.Widget _buildTotals(Order order, NumberFormat currencyFormat) {
    return pw.Container(
      alignment: pw.Alignment.centerRight,
      child: pw.Row(
        children: [
          pw.Spacer(flex: 6),
          pw.Expanded(
            flex: 4,
            child: pw.Column(
              crossAxisAlignment: pw.CrossAxisAlignment.start,
              children: [
                _buildTotalRow(
                  'Subtotal',
                  currencyFormat.format(order.subtotal ?? 0),
                ),
                if ((order.discount ?? 0) > 0)
                  _buildTotalRow(
                    'Discount',
                    '-${currencyFormat.format(order.discount)}',
                  ),
                if ((order.tax ?? 0) > 0)
                  _buildTotalRow('Taxes', currencyFormat.format(order.tax)),
                if ((order.deliveryFee ?? 0) > 0)
                  _buildTotalRow(
                    'Delivery Fee',
                    currencyFormat.format(order.deliveryFee),
                  ),
                pw.Divider(),
                _buildTotalRow(
                  'Total Amount',
                  currencyFormat.format(order.total),
                  isBold: true,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  static pw.Widget _buildTotalRow(
    String title,
    String amount, {
    bool isBold = false,
  }) {
    return pw.Padding(
      padding: const pw.EdgeInsets.symmetric(vertical: 4),
      child: pw.Row(
        mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
        children: [
          pw.Text(
            title,
            style: pw.TextStyle(
              fontWeight: isBold ? pw.FontWeight.bold : pw.FontWeight.normal,
            ),
          ),
          pw.Text(
            amount,
            style: pw.TextStyle(
              fontWeight: isBold ? pw.FontWeight.bold : pw.FontWeight.normal,
            ),
          ),
        ],
      ),
    );
  }

  static pw.Widget _buildFooter() {
    return pw.Column(
      crossAxisAlignment: pw.CrossAxisAlignment.center,
      children: [
        pw.Divider(),
        pw.SizedBox(height: 8),
        pw.Text(
          'Thank you for ordering with Food4Campus!',
          style: pw.TextStyle(fontWeight: pw.FontWeight.bold),
        ),
        pw.Text(
          'Generated automatically for your records.',
          style: const pw.TextStyle(fontSize: 10, color: PdfColors.grey600),
        ),
      ],
    );
  }
}
