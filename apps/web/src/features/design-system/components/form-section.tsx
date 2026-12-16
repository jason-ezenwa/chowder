import { useState } from 'react'
import { EyeIcon } from '@phosphor-icons/react/dist/csr/Eye'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { ChipInput } from '@/components/ui/chip-input'
import { ChoiceChips } from '@/components/ui/choice-chips'
import { Combobox } from '@/components/ui/combobox'
import { FileDrop } from '@/components/ui/file-drop'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group'
import { Label } from '@/components/ui/label'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { SPECIMEN_AREAS, SPECIMEN_DIETS, SPECIMEN_LEAVE_OUT, SPECIMEN_SPEND } from '../design-system.constants'
import { Section, Specimen } from './section.tsx'

export function FormSection() {
  return (
    <Section
      title="Inputs and selections"
      description="Fields are 52px solid white with a line border, radius 18, with the label above in soft ink and a helper line under. Selections are the only other place blue appears."
    >
      <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
        <Specimen label="Fields">
          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel htmlFor="ds-name">Your name</FieldLabel>
              <Input id="ds-name" defaultValue="Tolu Adeyemi" />
            </Field>
            <Field>
              <FieldLabel htmlFor="ds-email">Email</FieldLabel>
              <Input id="ds-email" type="email" placeholder="tolu@example.com" />
            </Field>
            <Field>
              <FieldLabel htmlFor="ds-password">Password</FieldLabel>
              <InputGroup>
                <InputGroupInput id="ds-password" type="password" defaultValue="chowder-time" />
                <InputGroupAddon align="inline-end" className="pr-1">
                  <Button variant="ghost" size="icon" aria-label="Show password">
                    <EyeIcon />
                  </Button>
                </InputGroupAddon>
              </InputGroup>
              <FieldDescription>At least 8 characters.</FieldDescription>
            </Field>
            <Field data-invalid>
              <FieldLabel htmlFor="ds-invalid">Invalid</FieldLabel>
              <Input id="ds-invalid" aria-invalid defaultValue="tolu@" />
              <FieldError>Enter a valid email address</FieldError>
            </Field>
            <Field data-disabled>
              <FieldLabel htmlFor="ds-disabled">Disabled</FieldLabel>
              <Input id="ds-disabled" disabled defaultValue="Read only" />
            </Field>
          </FieldGroup>
        </Specimen>
        <SelectionControls />
        <OtherControls />
      </div>
    </Section>
  )
}

function SelectionControls() {
  const [diet, setDiet] = useState<string[]>(['halal'])
  const [leaveOut, setLeaveOut] = useState<string[]>(['pork', 'okra'])
  const [spend, setSpend] = useState('5k')

  const [notify, setNotify] = useState(true)

  return (
    <Specimen label="Chips, segments and switch">
      <div className="flex flex-col gap-6">
        <FieldSet>
          <FieldLegend variant="label" id="ds-diet-label">
            Diet
          </FieldLegend>
          <ChoiceChips aria-labelledby="ds-diet-label" options={SPECIMEN_DIETS} value={diet} onChange={setDiet} />
        </FieldSet>
        <FieldSet>
          <FieldLegend variant="label" id="ds-leave-out-label">
            Leave out
          </FieldLegend>
          <ChoiceChips
            aria-labelledby="ds-leave-out-label"
            options={SPECIMEN_LEAVE_OUT}
            value={leaveOut}
            onChange={setLeaveOut}
          />
        </FieldSet>
        <FieldSet>
          <FieldLegend variant="label" id="ds-spend-label">
            Usual spend on a meal
          </FieldLegend>
          <SegmentedControl aria-labelledby="ds-spend-label" value={spend} onValueChange={setSpend}>
            {SPECIMEN_SPEND.map((option) => (
              <SegmentedControlItem key={option.value} value={option.value}>
                {option.label}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </FieldSet>
        <div className="flex flex-wrap items-center gap-6">
          <Field orientation="horizontal" className="w-auto">
            <Switch id="ds-switch-on" checked={notify} onCheckedChange={setNotify} />
            <Label htmlFor="ds-switch-on">Order updates</Label>
          </Field>
          <Field orientation="horizontal" className="w-auto">
            <Switch id="ds-switch-off" />
            <Label htmlFor="ds-switch-off">Weekly plan</Label>
          </Field>
          <Field orientation="horizontal" className="w-auto">
            <Checkbox id="ds-checkbox" defaultChecked />
            <Label htmlFor="ds-checkbox">Remember me</Label>
          </Field>
        </div>
        <p className="text-small text-muted-foreground">
          Chips have no check: unselected are outlined, selected fill with the brand tint. Switches are blue when on
          and the hairline colour when off.
        </p>
      </div>
    </Specimen>
  )
}

function OtherControls() {
  const [cravings, setCravings] = useState(['Suya', 'Jollof'])
  const [file, setFile] = useState<File | null>(null)
  const [area, setArea] = useState('yaba')

  return (
    <>
      <Specimen label="Select, combobox, textarea, chip input and suffixed field">
        <FieldGroup className="gap-4">
          <Field>
            <FieldLabel htmlFor="ds-select">Spice</FieldLabel>
            <Select defaultValue="medium">
              <SelectTrigger id="ds-select" className="w-full">
                <SelectValue placeholder="Choose a level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mild">Mild</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="hot">Hot</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel id="ds-combobox-label" htmlFor="ds-combobox">
              Delivery area
            </FieldLabel>
            <Combobox
              id="ds-combobox"
              aria-labelledby="ds-combobox-label"
              options={SPECIMEN_AREAS}
              value={area}
              onChange={setArea}
              placeholder="Choose an area"
              searchPlaceholder="Search areas"
              emptyMessage="No area matches"
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="ds-chips">Cravings</FieldLabel>
            <ChipInput id="ds-chips" placeholder="Add a craving" max={4} value={cravings} onChange={setCravings} />
          </Field>
          <Field>
            <FieldLabel htmlFor="ds-budget">Usual spend</FieldLabel>
            <InputGroup>
              <InputGroupInput id="ds-budget" inputMode="numeric" defaultValue="5,000" />
              <InputGroupAddon align="inline-end">
                <InputGroupText>per meal</InputGroupText>
              </InputGroupAddon>
            </InputGroup>
          </Field>
          <Field>
            <FieldLabel htmlFor="ds-textarea">Anything else</FieldLabel>
            <Textarea id="ds-textarea" placeholder="Tell Chowder what to keep in mind" />
          </Field>
        </FieldGroup>
      </Specimen>
      <Specimen label="File drop: empty or selected, and invalid">
        <FieldGroup className="gap-4">
          <FileDrop accept=".pdf,.png" file={file} onFileChange={setFile} hint="PDF or PNG, up to 5 MB" />
          <Field data-invalid>
            <FileDrop file={null} onFileChange={() => {}} hint="PDF or PNG, up to 5 MB" invalid />
            <FieldError>That file is over 5 MB</FieldError>
          </Field>
        </FieldGroup>
      </Specimen>
    </>
  )
}
