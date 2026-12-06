package az.maas.hesablayici.ui.screens

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.DateRange
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.AssistChip
import androidx.compose.material3.AssistChipDefaults
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import az.maas.hesablayici.domain.Field
import az.maas.hesablayici.domain.Formatters
import az.maas.hesablayici.domain.SalaryCalculator
import az.maas.hesablayici.domain.SalaryResult
import az.maas.hesablayici.domain.Validation
import az.maas.hesablayici.ui.AppViewModel
import az.maas.hesablayici.ui.UiState
import az.maas.hesablayici.ui.components.MonthSelector
import az.maas.hesablayici.ui.components.NumberField
import az.maas.hesablayici.ui.components.ResultRow
import az.maas.hesablayici.ui.components.SectionCard
import az.maas.hesablayici.ui.theme.LocalExtraColors
import az.maas.hesablayici.util.ShareHelper

@Composable
fun HomeScreen(state: UiState, vm: AppViewModel, onOpenCalendar: () -> Unit) {
    val record = state.current
    val validation = record.validate()
    val result = (validation as? Validation.Ok)?.let { SalaryCalculator.calculate(it.params) }
    val errors = (validation as? Validation.Invalid)?.errors ?: emptyMap()
    val generalError = (validation as? Validation.Invalid)?.general
    val i = record.inputs
    val context = LocalContext.current
    val extra = LocalExtraColors.current

    // Boş sahələr üçün səhv göstərmə: istifadəçi hələ yazmayıbsa, yalnız ipucu.
    fun err(f: Field, raw: String): String? = if (raw.isBlank()) null else errors[f]

    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp)
            .padding(bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        MonthSelector(
            year = state.selectedYear,
            month = state.selectedMonth,
            onPrev = { vm.shiftMonth(-1) },
            onNext = { vm.shiftMonth(1) },
            onPick = { y, m -> vm.selectMonth(y, m) },
        )

        HeroCard(result = result, useCalendar = record.useCalendar)

        if (generalError != null) {
            InfoBanner(text = generalError, warning = true)
        }

        SectionCard(
            title = "Maaş parametrləri",
            action = {
                AssistChip(
                    onClick = onOpenCalendar,
                    label = { Text(if (record.useCalendar) "Təqvim: aktiv" else "Təqvim") },
                    leadingIcon = {
                        Icon(Icons.Filled.DateRange, contentDescription = null, modifier = Modifier.size(18.dp))
                    },
                    colors = if (record.useCalendar) AssistChipDefaults.assistChipColors(
                        containerColor = MaterialTheme.colorScheme.primaryContainer,
                    ) else AssistChipDefaults.assistChipColors(),
                )
            },
        ) {
            NumberField(
                label = "Aylıq maaş",
                value = i.monthlySalary,
                onValueChange = { v -> vm.updateInputs { it.copy(monthlySalary = v) } },
                suffix = "AZN",
                placeholder = "350",
                error = err(Field.MONTHLY_SALARY, i.monthlySalary),
            )
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                NumberField(
                    label = "Gündəlik iş saatı",
                    value = i.dailyHours,
                    onValueChange = { v -> vm.updateInputs { it.copy(dailyHours = v) } },
                    suffix = "saat",
                    placeholder = "9",
                    error = err(Field.DAILY_HOURS, i.dailyHours),
                    modifier = Modifier.weight(1f),
                )
                NumberField(
                    label = "İş günləri",
                    value = i.workDays,
                    onValueChange = { v -> vm.updateInputs { it.copy(workDays = v) } },
                    suffix = "gün",
                    placeholder = "30",
                    integer = true,
                    error = err(Field.WORK_DAYS, i.workDays),
                    modifier = Modifier.weight(1f),
                )
            }
            if (!record.useCalendar) {
                NumberField(
                    label = "Gündəlik gecikmə",
                    value = i.dailyLateMinutes,
                    onValueChange = { v -> vm.updateInputs { it.copy(dailyLateMinutes = v) } },
                    suffix = "dəq",
                    placeholder = "0",
                    integer = true,
                    error = err(Field.DAILY_LATE, i.dailyLateMinutes),
                )
            } else {
                InfoBanner(
                    text = "Gecikmələr və işlənməyən günlər təqvimdən götürülür.",
                    warning = false,
                )
                Spacer(Modifier.height(8.dp))
            }
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                NumberField(
                    label = "Əlavə iş",
                    value = i.overtimeHours,
                    onValueChange = { v -> vm.updateInputs { it.copy(overtimeHours = v) } },
                    suffix = "saat",
                    placeholder = "0",
                    error = err(Field.OVERTIME_HOURS, i.overtimeHours),
                    modifier = Modifier.weight(1f),
                )
                NumberField(
                    label = "1 saat ödənişi",
                    value = i.overtimeRate,
                    onValueChange = { v -> vm.updateInputs { it.copy(overtimeRate = v) } },
                    suffix = "AZN",
                    placeholder = result?.let { Formatters.amount(it.hourlyRate) } ?: "0",
                    error = err(Field.OVERTIME_RATE, i.overtimeRate),
                    modifier = Modifier.weight(1f),
                )
            }
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                NumberField(
                    label = "Bonus",
                    value = i.bonus,
                    onValueChange = { v -> vm.updateInputs { it.copy(bonus = v) } },
                    suffix = "AZN",
                    placeholder = "0",
                    error = err(Field.BONUS, i.bonus),
                    modifier = Modifier.weight(1f),
                )
                NumberField(
                    label = "Digər tutulma",
                    value = i.otherDeductions,
                    onValueChange = { v -> vm.updateInputs { it.copy(otherDeductions = v) } },
                    suffix = "AZN",
                    placeholder = "0",
                    error = err(Field.OTHER_DEDUCTIONS, i.otherDeductions),
                    imeAction = ImeAction.Done,
                    modifier = Modifier.weight(1f),
                )
            }
            Text(
                "Əlavə iş ödənişi boş qalarsa, adi saatlıq maaş tətbiq olunur.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }

        if (result != null) {
            SectionCard(title = "Nəticə") {
                ResultRow("Ümumi iş saatı", "${Formatters.number(result.totalWorkHours)} saat")
                if (record.useCalendar) {
                    ResultRow("İşlənmiş günlər", "${result.workedDays} / ${i.workDays.trim()} gün")
                }
                ResultRow("Saatlıq maaş", Formatters.azn(result.hourlyRate))
                ResultRow("Dəqiqəlik maaş", Formatters.azn(result.minuteRate, 4))
                ResultRow("Ümumi gecikmə", Formatters.duration(result.totalLateMinutes))
                ResultRow("Aylıq maaş", Formatters.azn(result.monthlySalary))
                ResultRow("Gecikmə tutulması", "−" + Formatters.azn(result.lateDeduction), extra.negative)
                if (record.useCalendar && result.missedDays > 0) {
                    ResultRow(
                        "İşlənməyən günlər (${result.missedDays})",
                        "−" + Formatters.azn(result.absenceDeduction),
                        extra.negative,
                    )
                }
                ResultRow("Əlavə iş ödənişi", "+" + Formatters.azn(result.overtimePay), extra.positive)
                ResultRow("Bonus", "+" + Formatters.azn(result.bonus), extra.positive)
                ResultRow("Digər tutulmalar", "−" + Formatters.azn(result.otherDeductions), extra.negative)
                ResultRow(
                    "Alınacaq maaş",
                    Formatters.azn(result.finalSalary),
                    MaterialTheme.colorScheme.primary,
                    strong = true,
                    showDivider = false,
                )
            }

            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                OutlinedButton(
                    onClick = { ShareHelper.shareText(context, record, result) },
                    modifier = Modifier
                        .weight(1f)
                        .height(52.dp),
                    shape = RoundedCornerShape(16.dp),
                ) {
                    Icon(Icons.Filled.Share, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(8.dp))
                    Text("Mətn")
                }
                Button(
                    onClick = { ShareHelper.sharePdf(context, record, result) },
                    modifier = Modifier
                        .weight(1f)
                        .height(52.dp),
                    shape = RoundedCornerShape(16.dp),
                ) {
                    Icon(Icons.Filled.Share, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(8.dp))
                    Text("PDF")
                }
            }
            Text(
                "Bütün dəyişikliklər avtomatik yadda saxlanılır və Tarixçədə görünür.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.fillMaxWidth(),
            )
        }
    }
}

@Composable
private fun HeroCard(result: SalaryResult?, useCalendar: Boolean) {
    val extra = LocalExtraColors.current
    Box(
        Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(28.dp))
            .background(Brush.linearGradient(listOf(extra.heroStart, extra.heroEnd)))
            .padding(22.dp),
    ) {
        Column {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    Modifier
                        .size(8.dp)
                        .clip(RoundedCornerShape(4.dp))
                        .background(extra.accent)
                )
                Spacer(Modifier.width(8.dp))
                Text(
                    "Alınacaq maaş",
                    style = MaterialTheme.typography.titleMedium,
                    color = extra.onHero.copy(alpha = 0.85f),
                )
            }
            Spacer(Modifier.height(6.dp))
            AnimatedContent(
                targetState = result?.finalSalary,
                transitionSpec = { fadeIn() togetherWith fadeOut() },
                label = "final",
            ) { final ->
                if (final != null) {
                    Row(verticalAlignment = Alignment.Bottom) {
                        Text(
                            Formatters.amount(final),
                            style = MaterialTheme.typography.displayLarge,
                            color = extra.onHero,
                            maxLines = 1,
                            fontSize = if (Formatters.amount(final).length > 10) 40.sp else 52.sp,
                        )
                        Spacer(Modifier.width(8.dp))
                        Text(
                            "AZN",
                            style = MaterialTheme.typography.titleLarge,
                            color = extra.accent,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.padding(bottom = 10.dp),
                        )
                    }
                } else {
                    Text(
                        "— AZN",
                        style = MaterialTheme.typography.displayLarge,
                        color = extra.onHero.copy(alpha = 0.6f),
                    )
                }
            }
            Spacer(Modifier.height(14.dp))
            if (result != null) {
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    HeroStat("Saatlıq", Formatters.azn(result.hourlyRate), Modifier.weight(1f))
                    HeroStat("Gecikmə", Formatters.duration(result.totalLateMinutes), Modifier.weight(1f))
                }
                Spacer(Modifier.height(10.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    HeroStat("İş saatı", "${Formatters.number(result.totalWorkHours)} saat", Modifier.weight(1f))
                    HeroStat("Tutulma", Formatters.azn(result.lateDeduction), Modifier.weight(1f))
                }
                if (useCalendar) {
                    Spacer(Modifier.height(10.dp))
                    Text(
                        "Təqvim rejimi: ${result.workedDays} gün işlənib",
                        style = MaterialTheme.typography.bodySmall,
                        color = extra.onHero.copy(alpha = 0.8f),
                    )
                }
            } else {
                Text(
                    "Hesablamaq üçün aylıq maaş, iş saatı və iş günlərini daxil edin.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = extra.onHero.copy(alpha = 0.85f),
                )
            }
        }
    }
}

@Composable
private fun HeroStat(label: String, value: String, modifier: Modifier = Modifier) {
    val extra = LocalExtraColors.current
    Column(
        modifier
            .clip(RoundedCornerShape(16.dp))
            .background(Color.White.copy(alpha = 0.10f))
            .padding(horizontal = 12.dp, vertical = 10.dp)
    ) {
        Text(label, style = MaterialTheme.typography.labelMedium, color = extra.onHero.copy(alpha = 0.75f))
        Text(
            value,
            style = MaterialTheme.typography.titleMedium,
            color = extra.onHero,
            fontWeight = FontWeight.Bold,
            maxLines = 1,
        )
    }
}

@Composable
fun InfoBanner(text: String, warning: Boolean) {
    Surface(
        color = if (warning) MaterialTheme.colorScheme.errorContainer else MaterialTheme.colorScheme.secondaryContainer,
        shape = RoundedCornerShape(14.dp),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
            Icon(
                if (warning) Icons.Filled.Warning else Icons.Filled.Info,
                contentDescription = null,
                modifier = Modifier.size(18.dp),
            )
            Spacer(Modifier.width(10.dp))
            Text(text, style = MaterialTheme.typography.bodyMedium)
        }
    }
}
