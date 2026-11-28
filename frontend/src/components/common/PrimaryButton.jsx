
import styled from 'styled-components'

const Button = styled.button`
  width: 100%;
  min-height: 39px;
  padding: 10px 16px;
  background: #2563eb;
  color: white;
  border: none;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;

  &:hover {
    background: #1d4ed8;
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`

function PrimaryButton({ children, type = 'button', disabled = false, onClick }) {
  return (
    <Button type={type} disabled={disabled} onClick={onClick}>
      {children}
    </Button>
  )
}

export default PrimaryButton
